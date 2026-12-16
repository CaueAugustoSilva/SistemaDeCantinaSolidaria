import { test, expect } from '@playwright/test';
import { entrar, precisaDeConta } from './apoio.js';

test.describe('ST04 — Meu perfil (HU: gerenciar credenciais)', () => {
  test.beforeEach(async ({page}) => { precisaDeConta(); await entrar(page); await page.goto('/meu-perfil'); await expect(page.getByRole('heading',{name:'Meu perfil'})).toBeVisible(); });
  test('CT13 - nova senha abaixo do mínimo de 8 caracteres bloqueia envio (limite: 7)', async ({page}) => {
    await page.locator('#perfil-senha-antiga').fill('SenhaAtualTeste!');
    await page.locator('#perfil-senha-nova').fill('1234567');
    await page.locator('#perfil-senha-repetir').fill('1234567');
    await page.getByRole('button',{name:'Atualizar senha'}).click();
    expect(await page.locator('#perfil-senha-nova').evaluate(el => el.validity.tooShort)).toBe(true);
  });
  test('CT14 - confirmação de senha divergente é rejeitada (classe inválida)', async ({page}) => {
    await page.locator('#perfil-senha-antiga').fill('SenhaAtualTeste!');
    await page.locator('#perfil-senha-nova').fill('NovaSenha123!');
    await page.locator('#perfil-senha-repetir').fill('OutraSenha123!');
    await page.getByRole('button',{name:'Atualizar senha'}).click();
    await expect(page.getByRole('alert')).toContainText('A confirmação da nova senha não confere.');
  });
});
