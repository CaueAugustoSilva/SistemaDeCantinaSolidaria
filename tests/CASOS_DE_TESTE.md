# Especificação de casos de teste — Sistema de Cantina Solidária

**Escopo:** ST01 Cadastro de produtos; ST02 Vitrine; ST03 Sacola; ST04 Meu perfil. **Autenticação fora do escopo**, conforme orientação do professor.

**Nível:** E2E/sistema; **técnicas:** caixa-preta, classes de equivalência e análise de valores-limite. **Referência:** versão fornecida em 15/12/2026.

| CT | Suíte / história | Objetivo | Pré-condições / entradas | Técnica | Procedimento resumido | Resultado esperado |
|---|---|---|---|---|---|---|
| CT01 | ST01 / HU-PROD | Abrir formulário de cadastro | Conta vendedor ativa; catálogo acessível | Equivalência válida | Abrir Meus Produtos > Cadastrar produto > Cancelar | Modal abre com campos de produto e fecha ao cancelar |
| CT02 | ST01 / HU-PROD | Nome obrigatório | Nome vazio, categoria Doces e preço 5,00 | Equivalência inválida | Abrir modal, preencher demais dados e clicar Cadastrar produto | Navegador exige nome; nenhum produto criado |
| CT03 | ST01 / HU-PROD | Categoria obrigatória | Nome Cookie E2E, categoria vazia, preço 5,00 | Equivalência inválida | Abrir modal, preencher nome/preço, deixar categoria vazia, submeter | Seleção obrigatória; nenhum produto criado |
| CT04 | ST01 / HU-PROD | Preço maior que zero | Preço 0,00, nome/categoria válidos e foto sintética | Análise de valor-limite: 0 (inválido) | Preencher, anexar imagem de teste e enviar | Mensagem Informe um preço maior que zero; nenhum cadastro |
| CT05 | ST01 / HU-PROD | Foto obrigatória | Nome/categoria/preço válidos, foto ausente | Equivalência inválida | Preencher campos exceto foto, submeter | Input de foto exige seleção; cadastro não concluído |
| CT06 | ST01 / HU-PROD | Cadastrar produto válido | Preço 5,00, categoria Doces, imagem PNG sintética | Equivalência válida | Em banco isolado, habilitar cadastro, preencher, anexar foto e confirmar | Mensagem de sucesso e produto no catálogo; limpar massa depois |
| CT07 | ST02 / HU-VIT | Filtros visíveis | Comprador autenticado; vitrine de data atual | Equivalência válida | Abrir vitrine, verificar filtros | Título, data, categoria, vendedor e busca visíveis |
| CT08 | ST02 / HU-VIT | Busca inexistente | PRODUTO-QUE-NAO-EXISTE-E2E-XYZ987 | Equivalência sem correspondência | Buscar cadeia inexistente | Nenhuma oferta encontrada e 0 produtos |
| CT09 | ST02 / HU-VIT | Limpar busca | TESTE-E2E-SEM-RESULTADOS | Equivalência válida | Buscar e clicar Limpar filtros | Busca vazia |
| CT10 | ST03 / HU-SAC | Aumentar quantidade | 1 unidade na sacola; clicar + | Limite inferior interno (1→2) | Adicionar oferta e aumentar quantidade | Quantidade 2; subtotal recalculado |
| CT11 | ST03 / HU-SAC | Remover item | 1 unidade na sacola | Limite 1→0 por remoção | Adicionar oferta e remover | Sacola vazia |
| CT12 | ST03 / HU-SAC | Persistência da sacola | 1 item na sacola | Equivalência válida | Adicionar oferta, recarregar página | Item permanece |
| CT13 | ST04 / HU-PER | Senha inferior ao mínimo | Senha de 7 caracteres | Limite inferior externo (7<8) | Preencher formulário de senha, tentar submeter | Validação tooShort; não altera senha |
| CT14 | ST04 / HU-PER | Confirmação divergente | Duas novas senhas distintas | Equivalência inválida | Preencher e submeter | Erro de confirmação; não altera senha |

## Critérios de aceitação por suíte
- **ST01:** formulário disponível, campos obrigatórios validados, preço positivo e foto exigida. Cadastro válido só no ambiente de teste isolado.
- **ST02:** a vitrine apresenta filtros e informa buscas sem resultado.
- **ST03:** quantidade positiva, remoção e persistência do item na conta de teste.
- **ST04:** senha curta e confirmação divergente são rejeitadas antes de modificar credenciais.

## Observações metodológicas
- CT01–CT06 são exclusivamente testes do **cadastro de produtos**, não de login. A sessão preexistente é uma pré-condição técnica.
- O CT06 cria registro e só roda quando `E2E_PERMITIR_CADASTRO=SIM`; usar **base isolada** e apagar produto sintético após a execução.
- Nos testes com formulário HTML, impedimento do envio é verificado via estado de validade do campo; sem chamadas simuladas ao backend.
- Os scripts de ST02, ST03 e ST04 permanecem testes independentes da autenticação como funcionalidade.
- Resultados obtidos e evidências: preencher somente depois da execução real.
