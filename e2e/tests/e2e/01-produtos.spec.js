import { test, expect } from '@playwright/test';
import { entrarComoVendedor, precisaDeVendedor } from './apoio.js';
import path from 'node:path';

const abrir = async (page) => {
  await page.getByRole('button', {name: 'Cadastrar produto', exact: true}).first().click();
  await expect(page.getByRole('dialog', {name:'Cadastrar novo produto'})).toBeVisible();
};
const camposValidos = async (page, nome='Produto E2E de teste') => {
  await page.locator('#prod-nome').fill(nome);
  await page.locator('#prod-categoria').selectOption('Doces');
  // CampoMoeda: 500 equivale a R$ 5,00. O campo pode estar controlado por React.
  await page.locator('#prod-preco').fill('5,00');
};

// ST01 não testa login: a sessão de vendedor é apenas uma pré-condição compartilhada.
test.describe('ST01 — Cadastro de produtos pelo vendedor', () => {
  test.beforeEach(async ({page}) => {
    precisaDeVendedor();
    await entrarComoVendedor(page);
    await abrir(page);
  });

  test('CT01 - abrir formulário de cadastro por botão (classe válida de navegação)', async ({page}) => {
    await expect(page.locator('#prod-nome')).toBeVisible();
    await expect(page.locator('#prod-categoria')).toBeVisible();
    await expect(page.locator('#prod-preco')).toBeVisible();
    await expect(page.locator('#prod-foto')).toBeVisible();
    await page.getByRole('button',{name:'Cancelar',exact:true}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('CT02 - nome ausente impede cadastro (classe inválida)', async ({page}) => {
    await page.locator('#prod-categoria').selectOption('Doces');
    await page.locator('#prod-preco').fill('5,00');
    await page.getByRole('dialog').getByRole('button',{name:'Cadastrar produto'}).click();
    expect(await page.locator('#prod-nome').evaluate(el=>el.validity.valueMissing)).toBe(true);
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('CT03 - categoria não selecionada impede cadastro (classe inválida)', async ({page}) => {
    await page.locator('#prod-nome').fill('Cookie E2E');
    await page.locator('#prod-preco').fill('5,00');
    await page.getByRole('dialog').getByRole('button',{name:'Cadastrar produto'}).click();
    expect(await page.locator('#prod-categoria').evaluate(el=>el.validity.valueMissing)).toBe(true);
  });

  test('CT04 - preço zero é rejeitado (limite inferior externo)', async ({page}) => {
    await page.locator('#prod-nome').fill('Cookie E2E');
    await page.locator('#prod-categoria').selectOption('Doces');
    await page.locator('#prod-preco').fill('0,00');
    // Foto obrigatória do HTML pode bloquear o submit antes da regra do preço.
    // Anexa uma imagem sintética para exercitar a validação de preço em tela.
    await page.locator('#prod-foto').setInputFiles(path.resolve('fixtures/produto-teste.png'));
    await page.getByRole('dialog').getByRole('button',{name:'Cadastrar produto'}).click();
    await expect(page.getByRole('alert')).toContainText('Informe um preço maior que zero.');
  });

  test('CT05 - foto ausente impede cadastro (classe inválida)', async ({page}) => {
    await camposValidos(page);
    await page.getByRole('dialog').getByRole('button',{name:'Cadastrar produto'}).click();
    expect(await page.locator('#prod-foto').evaluate(el=>el.validity.valueMissing)).toBe(true);
  });

  test('CT06 - cadastro válido com foto e preço positivo (classe válida; execução controlada)', async ({page}) => {
    test.skip(process.env.E2E_PERMITIR_CADASTRO !== 'SIM', 'Habilitar E2E_PERMITIR_CADASTRO=SIM somente em banco isolado; não equivale a aprovação.');
    const nome=`Produto E2E ${Date.now()}`;
    await camposValidos(page, nome);
    await page.locator('#prod-foto').setInputFiles(path.resolve('fixtures/produto-teste.png'));
    await page.getByRole('dialog').getByRole('button',{name:'Cadastrar produto'}).click();
    await expect(page.getByRole('status')).toContainText('Produto cadastrado com sucesso!');
    await expect(page.getByText(nome,{exact:true}).first()).toBeVisible();
    // Remover o produto de teste após conferir na base isolada, conforme PROCEDIMENTOS.md.
  });
});
