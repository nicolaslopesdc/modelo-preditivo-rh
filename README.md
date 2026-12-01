# Turnover IBM: site do TCC

Site estático que explica, passo a passo, o modelo preditivo do TCC
*Modelagem Preditiva e Inteligência Artificial na Análise de Turnover* (IESB) e permite testar um perfil.

- O modelo (Regressão Logística L1) roda no navegador, com os mesmos pesos do notebook (`model.js` + `modelo.json`).
  As previsões batem com o scikit-learn em todos os 441 funcionários do teste e em 300 perfis alterados (diferença < 1e-15).
- O plano de retenção usa o GPT-OSS 120B (Groq) por uma função serverless (`api/plano.js`). A chave nunca vai para o navegador.

## Publicar na Vercel
1. Crie um repositório no GitHub e suba **o conteúdo desta pasta** (index.html, app.js, model.js, styles.css, modelo.json, api/, package.json, vercel.json).
2. Em https://vercel.com, clique em **Add New > Project**, importe o repositório e mantenha:
   - Framework Preset: **Other**
   - Build Command: vazio · Output Directory: vazio (raiz)
3. Antes de clicar em Deploy, abra **Environment Variables** e crie:
   - Nome: `GROQ_API_KEY` · Valor: sua chave de https://console.groq.com/keys
4. Clique em **Deploy**. O endereço sai no formato `https://seu-projeto.vercel.app`.

Se você criar a variável depois do primeiro deploy, faça um **Redeploy** para ela valer.

Também dá para publicar pelo terminal: `npm i -g vercel`, depois `vercel` dentro desta pasta, e `vercel env add GROQ_API_KEY`.

## Testar no computador
- Só o site (sem a IA): `python -m http.server 8000` nesta pasta e abra http://localhost:8000
- Site + IA: `npm i -g vercel` e `vercel dev`, com a variável `GROQ_API_KEY` configurada.

## Dica para a apresentação
Gere um QR code com o endereço da Vercel e coloque no último slide ou no banner. O site funciona bem no celular e
aguenta muitos acessos ao mesmo tempo, porque o cálculo do risco acontece no aparelho de cada pessoa.
O plano com IA depende do limite gratuito da Groq. Se muita gente clicar ao mesmo tempo, o site avisa e pede para tentar de novo.
