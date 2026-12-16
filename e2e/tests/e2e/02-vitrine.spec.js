import { test, expect } from '@playwright/test';
import { entrar, precisaDeConta } from './apoio.js';

test.describe('ST02 — Vitrine (HU: consultar ofertas)', () => {
  test.beforeEach(async ({page}) => { precisaDeConta(); await entrar(page); await page.goto('/vitrine'); });
  test('CT07 - exibe filtros e resultados da data selecionada (classe válida)', async ({page}) => {
    await expect(page.getByRole('heading', {name:'Vitrine Digital do Campus'})).toBeVisible();
    await expect(page.locator('#data-oferta')).toHaveValue(/^\d{2}\/\d{2}\/\d{4}$/);
    await expect(page.locator('#categoria-vitrine')).toBeVisible();
    await expect(page.locator('#vendedor-vitrine')).toBeVisible();
    await expect(page.getByRole('searchbox', {name:'Buscar ofertas'})).toBeVisible();
  });
  test('CT08 - busca sem correspondência exibe estado vazio (classe inválida)', async ({page}) => {
    await page.getByRole('searchbox', {name:'Buscar ofertas'}).fill('PRODUTO-QUE-NAO-EXISTE-E2E-XYZ987');
    await expect(page.getByText('Nenhuma oferta encontrada.')).toBeVisible();
    await expect(page.getByText('0 produtos')).toBeVisible();
  });
  test('CT09 - limpar filtros restaura campo de busca (equivalência)', async ({page}) => {
    await page.getByRole('searchbox', {name:'Buscar ofertas'}).fill('TESTE-E2E-SEM-RESULTADOS');
    await expect(page.getByRole('button', {name:'Limpar filtros'})).toBeVisible();
    await page.getByRole('button', {name:'Limpar filtros'}).click();
    await expect(page.getByRole('searchbox', {name:'Buscar ofertas'})).toHaveValue('');
  });
});
