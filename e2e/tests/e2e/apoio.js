import { expect, test } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.test', quiet: true });

export const conta = {
  email: process.env.E2E_COMPRADOR_EMAIL,
  senha: process.env.E2E_COMPRADOR_SENHA,
  produto: process.env.E2E_PRODUTO_NOME,
  vendedorEmail: process.env.E2E_VENDEDOR_EMAIL,
  vendedorSenha: process.env.E2E_VENDEDOR_SENHA,
};

export function precisaDeConta() {
  test.skip(!conta.email || !conta.senha, 'Requer E2E_COMPRADOR_EMAIL e E2E_COMPRADOR_SENHA em .env.test; não é aprovado automaticamente.');
}
export function precisaDeOferta() {
  precisaDeConta();
  test.skip(!conta.produto, 'Requer E2E_PRODUTO_NOME com oferta disponível em ambiente de testes.');
}
export async function entrar(page) {
  await page.goto('/login');
  await page.getByLabel('E-mail institucional ou pessoal *').fill(conta.email);
  await page.getByLabel('Senha *').fill(conta.senha);
  await page.getByRole('button', { name: 'Acessar Cantina Solidária' }).click();
  await expect(page).toHaveURL(/\/(vitrine|vendedor|admin)/);
}
export async function adicionarOferta(page) {
  await page.goto('/vitrine');
  const cartao = page.getByRole('button', { name: /Ver produtos de .*:/ }).filter({ hasText: conta.produto });
  await expect(cartao.first()).toBeVisible();
  await cartao.first().click();
  await expect(page.getByRole('heading', {name:/Produtos ofertados hoje/})).toBeVisible();
  const artigo = page.locator('article').filter({ has: page.getByRole('heading', {name:conta.produto,exact:true}) }).first();
  await artigo.getByRole('button', {name:'Adicionar à sacola'}).click();
  await expect(page.getByRole('status').filter({hasText:'adicionado à sacola'})).toBeVisible();
}

// Autenticação é apenas pré-condição técnica, não uma funcionalidade selecionada para teste.
export function precisaDeVendedor() {
  test.skip(!conta.vendedorEmail || !conta.vendedorSenha, 'Requer conta isolada de vendedor em .env.test (bloqueado, não aprovado).');
}
export async function entrarComoVendedor(page) {
  await page.goto('/login');
  await page.getByLabel('E-mail institucional ou pessoal *').fill(conta.vendedorEmail);
  await page.getByLabel('Senha *').fill(conta.vendedorSenha);
  await page.getByRole('button', { name: 'Acessar Cantina Solidária' }).click();
  await expect(page).toHaveURL(/\/(vitrine|vendedor|admin)/);
  await page.goto('/vendedor/produtos');
  await expect(page.getByRole('heading', {name: 'Meus Produtos'})).toBeVisible();
}
