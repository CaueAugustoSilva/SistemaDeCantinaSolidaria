import { test, expect } from '@playwright/test';
import { entrar, adicionarOferta, conta, precisaDeOferta } from './apoio.js';

test.describe('ST03 — Sacola (HU: selecionar e calcular itens)', () => {
  test.beforeEach(async ({page}) => {
    precisaDeOferta();
    await entrar(page);
    await adicionarOferta(page);
    await page.goto('/sacola');
  });
  test('CT10 - aumentar quantidade eleva de 1 para 2 (limite inferior válido)', async ({page}) => {
    const mais=page.getByRole('button',{name:`Aumentar ${conta.produto}`});
    await expect(mais).toBeVisible();
    await mais.click();
    await expect(page.getByRole('button',{name:`Diminuir ${conta.produto}`}).locator('..').getByText('2',{exact:true})).toBeVisible();
  });
  test('CT11 - remover item faz sacola ficar vazia (fronteira 1 → 0 por remoção)', async ({page}) => {
    await page.getByRole('button',{name:`Remover ${conta.produto}`}).click();
    await expect(page.getByText('Sua sacola está vazia. Escolha produtos na vitrine.')).toBeVisible();
  });
  test('CT12 - sacola permanece após recarregar a página (persistência)', async ({page}) => {
    await expect(page.getByText(conta.produto,{exact:true}).first()).toBeVisible();
    await page.reload();
    await expect(page.getByText(conta.produto,{exact:true}).first()).toBeVisible();
  });
});
