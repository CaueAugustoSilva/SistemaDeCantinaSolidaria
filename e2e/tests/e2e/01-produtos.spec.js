
import { test, expect } from '@playwright/test';
import {
  entrarComoVendedor,
  precisaDeVendedor
} from './apoio.js';
import path from 'node:path';

// =====================================================
// ST01 - CADASTRO DE PRODUTOS DO VENDEDOR
// SISTEMA DE CANTINA SOLIDÁRIA - IFRJ
// =====================================================

const FOTO_TESTE = path.resolve(
  'fixtures/produto-teste.png'
);

const DESCRICAO_TESTE =
  'Cookie artesanal de chocolate com recheio de ' +
  'creme de avelã. Contém trigo, leite e derivados. ' +
  'Produto cadastrado exclusivamente para testes E2E.';

// =====================================================
// FUNÇÕES AUXILIARES
// =====================================================

async function abrirFormulario(page) {
  await page.getByRole('button', {
    name: 'Cadastrar produto',
    exact: true
  }).first().click();

  await expect(
    page.getByRole('dialog', {
      name: 'Cadastrar novo produto'
    })
  ).toBeVisible();
}

async function preencherDadosValidos(
  page,
  nome = 'Produto E2E'
) {
  await page.locator('#prod-nome').fill(nome);

  await page.locator('#prod-tipo')
    .selectOption('comida');

  await page.locator('#prod-categoria')
    .selectOption('Doces');

  await page.locator('#prod-preco').fill('5,00');

  await page.locator('#prod-descricao')
    .fill(DESCRICAO_TESTE);
}

async function preencherDataOferta(page) {

  // Obtém a data local do navegador.
  const data = await page.evaluate(() => {
    const hoje = new Date();

    const dia = String(
      hoje.getDate()
    ).padStart(2, '0');

    const mes = String(
      hoje.getMonth() + 1
    ).padStart(2, '0');

    const ano = hoje.getFullYear();

    return {
      br: `${dia}/${mes}/${ano}`,
      iso: `${ano}-${mes}-${dia}`
    };
  });

  // Preenche o componente DataBR.
  const campo = page.locator('#oferta-data');

  await campo.scrollIntoViewIfNeeded();

  const tipo = await campo.getAttribute('type');

  await campo.fill(
    tipo === 'date' ? data.iso : data.br
  );

  await campo.press('Tab');

  // Seleciona turno e quantidade.
  await page.locator('#oferta-turno')
    .selectOption('Manhã');

  await page.locator('#oferta-qtd').fill('10');

  // Importante: incluir a data na lista.
  await page.getByRole('button', {
    name: 'Adicionar data',
    exact: true
  }).click();

  // Confirma que a data entrou na lista.
  await expect(
    page.getByRole('dialog')
      .getByText(data.br, { exact: false })
  ).toBeVisible();

  console.log(
    `DATA ADICIONADA: ${data.br} | Manhã | 10 unidades`
  );

  return data;
}

// =====================================================
// DIAGNÓSTICO DAS REQUISIÇÕES
// =====================================================

function monitorarApi(page) {
  const eventos = [];

  function caminho(url) {
    try {
      const parsed = new URL(url);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return 'URL inválida';
    }
  }

  function relevante(url) {
    try {
      const parsed = new URL(url);
      return (
        parsed.pathname.includes('/produtos') ||
        parsed.pathname.includes('/upload')
      );
    } catch {
      return false;
    }
  }

  const iniciou = request => {
    if (!relevante(request.url())) return;

    eventos.push(
      `INICIO ${request.method()} ${caminho(request.url())}`
    );
  };

  const respondeu = response => {
    if (!relevante(response.url())) return;

    eventos.push(
      `HTTP ${response.status()} ` +
      `${response.request().method()} ` +
      caminho(response.url())
    );
  };

  const falhou = request => {
    if (!relevante(request.url())) return;

    eventos.push(
      `FALHA DE REDE ${request.method()} ` +
      `${caminho(request.url())} - ` +
      `${request.failure()?.errorText || 'sem detalhe'}`
    );
  };

  page.on('request', iniciou);
  page.on('response', respondeu);
  page.on('requestfailed', falhou);

  return {
    eventos,

    parar() {
      page.off('request', iniciou);
      page.off('response', respondeu);
      page.off('requestfailed', falhou);
    }
  };
}

// =====================================================
// SUÍTE ST01
// =====================================================

test.describe(
  'ST01 — Cadastro de produtos pelo vendedor',
  () => {

    test.beforeEach(async ({ page }) => {
      precisaDeVendedor();

      await entrarComoVendedor(page);
      await abrirFormulario(page);
    });

    // ================================================
    // CT01 - ABERTURA DO FORMULÁRIO
    // ================================================

    test(
      'CT01 - abrir formulário de cadastro',
      async ({ page }) => {

        await expect(
          page.locator('#prod-nome')
        ).toBeVisible();

        await expect(
          page.locator('#prod-categoria')
        ).toBeVisible();

        await expect(
          page.locator('#prod-preco')
        ).toBeVisible();

        await expect(
          page.locator('#prod-descricao')
        ).toBeVisible();

        await expect(
          page.locator('#prod-foto')
        ).toBeVisible();

        await page.getByRole('button', {
          name: 'Cancelar',
          exact: true
        }).click();

        await expect(
          page.getByRole('dialog')
        ).toHaveCount(0);
      }
    );

    // ================================================
    // CT02 - NOME OBRIGATÓRIO
    // ================================================

    test(
      'CT02 - nome ausente impede cadastro',
      async ({ page }) => {

        await page.locator('#prod-categoria')
          .selectOption('Doces');

        await page.locator('#prod-preco')
          .fill('5,00');

        await page.getByRole('dialog')
          .getByRole('button', {
            name: 'Cadastrar produto'
          }).click();

        const invalido = await page
          .locator('#prod-nome')
          .evaluate(el => el.validity.valueMissing);

        expect(invalido).toBe(true);

        await expect(
          page.getByRole('dialog')
        ).toBeVisible();
      }
    );

    // ================================================
    // CT03 - CATEGORIA OBRIGATÓRIA
    // ================================================

    test(
      'CT03 - categoria ausente impede cadastro',
      async ({ page }) => {

        await page.locator('#prod-nome')
          .fill('Cookie E2E');

        await page.locator('#prod-preco')
          .fill('5,00');

        await page.getByRole('dialog')
          .getByRole('button', {
            name: 'Cadastrar produto'
          }).click();

        const invalido = await page
          .locator('#prod-categoria')
          .evaluate(el => el.validity.valueMissing);

        expect(invalido).toBe(true);
      }
    );

    // ================================================
    // CT04 - PREÇO ZERO
    // ================================================

    test(
      'CT04 - preço zero é rejeitado',
      async ({ page }) => {

        await page.locator('#prod-nome')
          .fill('Cookie E2E');

        await page.locator('#prod-categoria')
          .selectOption('Doces');

        await page.locator('#prod-preco')
          .fill('0,00');

        await page.locator('#prod-foto')
          .setInputFiles(FOTO_TESTE);

        await page.getByRole('dialog')
          .getByRole('button', {
            name: 'Cadastrar produto'
          }).click();

        await expect(
          page.getByRole('alert')
        ).toContainText(
          'Informe um preço maior que zero.'
        );
      }
    );

    // ================================================
    // CT05 - FOTO OBRIGATÓRIA
    // ================================================

    test(
      'CT05 - foto ausente impede cadastro',
      async ({ page }) => {

        await preencherDadosValidos(page);

        await page.getByRole('dialog')
          .getByRole('button', {
            name: 'Cadastrar produto'
          }).click();

        const invalido = await page
          .locator('#prod-foto')
          .evaluate(el => el.validity.valueMissing);

        expect(invalido).toBe(true);
      }
    );

    // ================================================
    // CT06 - CADASTRO COMPLETO E VÁLIDO
    // ================================================

    test(
      'CT06 - cadastro válido com foto e preço positivo (classe válida; execução controlada)',
      async ({ page }, testInfo) => {

        test.skip(
          process.env.E2E_PERMITIR_CADASTRO !== 'SIM',
          'Execute somente em ambiente de testes isolado.'
        );

        const nome = `Produto E2E ${Date.now()}`;

        const api = monitorarApi(page);

        try {

          // ==========================================
          // 1. PREENCHER DADOS DO PRODUTO
          // ==========================================

          await preencherDadosValidos(page, nome);

          await expect(
            page.locator('#prod-nome')
          ).toHaveValue(nome);

          await expect(
            page.locator('#prod-preco')
          ).toHaveValue('5,00');

          await expect(
            page.locator('#prod-descricao')
          ).toHaveValue(DESCRICAO_TESTE);

          // ==========================================
          // 2. ANEXAR FOTO
          // ==========================================

          const foto = page.locator('#prod-foto');

          await foto.setInputFiles(FOTO_TESTE);

          // Aguarda o React atualizar a prévia.
          await expect(
            page.getByRole('img', {
              name: 'Prévia do produto'
            })
          ).toBeVisible();

          const fotoValida = await foto.evaluate(
            el => ({
              selecionada: Boolean(el.files?.length),
              tamanho: el.files?.[0]?.size || 0
            })
          );

          expect(fotoValida.selecionada).toBe(true);
          expect(fotoValida.tamanho).toBeGreaterThan(0);

          // ==========================================
          // 3. CADASTRAR DATA DA OFERTA
          // ==========================================

          const data = await preencherDataOferta(page);

          // A data precisa estar na lista antes
          // de enviar o cadastro.
          await expect(
            page.getByRole('dialog')
              .getByText(data.br, { exact: false })
          ).toBeVisible();

          // ==========================================
          // 4. VERIFICAR O FORMULÁRIO
          // ==========================================

          const camposInvalidos = await page
            .getByRole('dialog')
            .locator(':invalid')
            .evaluateAll(elementos =>
              elementos.map(el => el.id || el.name)
            );

          expect(
            camposInvalidos,
            'Existem campos inválidos antes do cadastro.'
          ).toEqual([]);

          // ==========================================
          // 5. ENVIAR CADASTRO
          // ==========================================

          await page.getByRole('dialog')
            .getByRole('button', {
              name: 'Cadastrar produto'
            }).click();

          const sucesso = page.getByRole('status')
            .filter({
              hasText: 'Produto cadastrado com sucesso!'
            });

          const erro = page.getByRole('dialog')
            .getByRole('alert');

          // ==========================================
          // 6. AGUARDAR CONFIRMAÇÃO OU ERRO
          // ==========================================

          const resultado = await expect.poll(
            async () => {

              if (await sucesso.isVisible()
                .catch(() => false)) {
                return 'SUCESSO';
              }

              if (await erro.isVisible()
                .catch(() => false)) {
                return 'ERRO';
              }

              return 'AGUARDANDO';
            },
            {
              timeout: 20000,
              intervals: [200, 500, 1000]
            }
          ).not.toBe('AGUARDANDO')
            .then(async () => {
              if (await erro.isVisible()
                .catch(() => false)) {
                return 'ERRO';
              }
              return 'SUCESSO';
            });

          if (resultado === 'ERRO') {
            const mensagem = await erro.innerText();

            throw new Error(
              `A aplicação exibiu: ${mensagem}`
            );
          }

          // ==========================================
          // 7. VERIFICAR CADASTRO CONCLUÍDO
          // ==========================================

          await expect(sucesso).toBeVisible();

          await expect(
            page.getByRole('dialog')
          ).toHaveCount(0);

          await expect(
            page.getByText(nome, {
              exact: true
            }).first()
          ).toBeVisible();

          // Confirma descrição no catálogo.
          await expect(
            page.getByText(DESCRICAO_TESTE, {
              exact: true
            }).first()
          ).toBeVisible();

          // Confirma data da oferta no catálogo.
          await expect(
            page.getByText(data.br, {
              exact: false
            }).first()
          ).toBeVisible();

          console.log(
            'CT06 APROVADO!'
          );

          console.log(
            api.eventos.join('\n')
          );

        } catch (falha) {

          // ==========================================
          // 8. REGISTRAR EVIDÊNCIAS
          // ==========================================

          const captura = testInfo.outputPath(
            'CT06-falha.png'
          );

          await page.screenshot({
            path: captura,
            fullPage: true
          });

          await testInfo.attach(
            'CT06 - screenshot',
            {
              path: captura,
              contentType: 'image/png'
            }
          );

          const diagnostico = [
            `ERRO: ${falha.message}`,
            '',
            'REQUISIÇÕES:',
            ...api.eventos
          ].join('\n');

          await testInfo.attach(
            'CT06 - diagnostico da API',
            {
              body: diagnostico,
              contentType: 'text/plain'
            }
          );

          throw new Error(diagnostico);

        } finally {
          api.parar();
        }
      }
    );
  }
);
