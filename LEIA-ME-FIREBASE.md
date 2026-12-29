# Ligar o painel da equipe (Firebase)

O painel da equipe e o bloqueio de horários confirmados usam o **Firebase**, do Google. É gratuito para o tamanho de um salão e funciona em qualquer navegador (Chrome, Brave, Safari, Edge...), sem precisar de conta Claude.

Faça uma vez só, no computador.

## 1. Criar o projeto
1. Entre em https://console.firebase.google.com com uma conta Google.
2. **Adicionar projeto** → nome, por exemplo `estudio-marcia-silva` → pode desativar o Google Analytics → **Criar projeto**.

## 2. Ligar o login
1. Menu **Criação → Authentication → Vamos começar**.
2. Aba **Sign-in method** → **E-mail/senha** → ative e salve.
3. Aba **Users** → **Adicionar usuário**:
   - E-mail: `estudiomarcia7422@equipe.estudiomarcia.com`
   - Senha: a senha da equipe (mínimo 6 caracteres)
   
   Na tela do site a equipe digita só `estudiomarcia7422` e a senha. O site completa o e-mail sozinho.
   Se quiser um login para cada pessoa, crie mais usuários da mesma forma (ex.: `enzo@equipe.estudiomarcia.com`).

## 3. Criar o banco de dados
1. Menu **Criação → Firestore Database → Criar banco de dados**.
2. Local: `southamerica-east1 (São Paulo)`. Modo **produção**.
3. Aba **Regras**: apague tudo, cole o conteúdo do arquivo `firestore.rules` e clique em **Publicar**.

## 4. Pegar a configuração e colar no site
1. Engrenagem ao lado de **Visão geral do projeto → Configurações do projeto**.
2. Em **Seus aplicativos** clique no ícone **</>** (Web), dê um apelido e registre.
3. Copie o objeto `firebaseConfig` (apiKey, authDomain, projectId...).
4. Abra o arquivo `firebase-config.js` e troque `var FIREBASE_CONFIG = null;` por esse objeto, assim:

```js
var FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

(A `apiKey` do Firebase pode ficar no site. Quem protege os dados são as regras do passo 3.)

## 5. Publicar o site
Publique a pasta inteira no Netlify (ou GitHub Pages), como já combinamos.

## Como usar
- A cliente faz o pedido no site. Ele fica **pendente**.
- A equipe abre **Equipe** no menu, entra com usuário e senha e escolhe o nome.
- **Confirmar horário** deixa o horário indisponível no calendário para todas as clientes.
- Se a cliente desistir: **Cancelar e liberar horário**.
- **Agendamento manual:** no painel, botão **+ Novo agendamento manual** para marcar uma cliente que chamou no WhatsApp ou foi ao salão. O horário já entra como confirmado e fica indisponível no site.

> Sempre que o arquivo `firestore.rules` mudar, cole o conteúdo de novo em Firestore → Regras → Publicar.

## Observações
- O login da equipe é protegido pelo Firebase, não só pela tela do site.
- Qualquer pessoa pode enviar um pedido (é assim que a cliente agenda). Pedidos falsos só aparecem como pendentes e você pode recusá-los.
- A escolha do nome ("Quem está entrando?") serve para registrar quem confirmou. Como o login é compartilhado, ela não prova identidade. Para isso, crie um usuário por pessoa.
- Se trocar a senha da equipe: Firebase → Authentication → Users → o usuário → **Redefinir senha**.
