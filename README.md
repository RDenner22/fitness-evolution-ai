# Fitness Evolution AI

Diário de treino, alimentação, água, sono, cardio, medidas e metas, feito para o celular.
Funciona sem internet e sincroniza quando a conexão volta.

**Abrir o app:** https://rdenner22.github.io/fitness-evolution-ai/

O cadastro é por convite. O app já vem com um treino completo de quatro dias, que cada pessoa pode editar, trocar ou apagar.

## Como está montado

| Parte | Onde fica | O que faz |
|---|---|---|
| Frontend | Este repositório, no GitHub Pages | Site em HTML, CSS e JavaScript, sem etapa de build |
| Login | Supabase Auth | E-mail e senha |
| Dados | Supabase Postgres | Uma linha por registro, na tabela `records` |
| Fotos | Supabase Storage, bucket privado `photos` | Só recebe fotos se a pessoa ligar a opção em Ajustes |
| Convites e conta | Edge Function `conta` | Cadastro com código, senha nova e exclusão da conta |

- `js/nuvem.js`: login, sincronização, fotos e convites.
- `js/store.js`: registros na memória, no aparelho e na fila de envio.
- `js/pdfplan.js` e `js/ocr.js`: leitura de treino em PDF, foto ou print, feita no aparelho da pessoa.
- `supabase/migrations`: tabelas, permissões e regras de acesso.
- `supabase/functions/conta`: código da função.

## Segurança

- Toda tabela usa Row Level Security: cada pessoa lê e grava só os próprios registros.
- A chave em `js/nuvem.js` é a publicável, feita para ficar no navegador. A chave secreta existe só dentro do Supabase.
- Nunca coloque neste repositório backups, fotos, medidas ou chaves secretas.

## Atualizar

Uma mudança na branch `main` atualiza o site em alguns minutos. Ao mudar qualquer arquivo do app, mude também o valor de `V` em `sw.js`, para os aparelhos buscarem a versão nova.

## Créditos e licenças

- Boneco neon (pasta `img`): adaptado do atlas [Z-Anatomy](https://www.z-anatomy.com), derivado do BodyParts3D, sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br), com mudanças de proporção, luz e cor.
- Manequim 3D: gerado a partir da base do MakeHuman (CC0).
- Valores nutricionais: Tabela Brasileira de Composição de Alimentos (TACO, Unicamp).
- Fontes Barlow e Barlow Condensed (SIL Open Font License).
- Bibliotecas: supabase-js e jsPDF (MIT) e PDF.js e Tesseract.js (Apache 2.0), com as licenças em `lib`.

O app não substitui avaliação médica nem de um profissional de educação física.
