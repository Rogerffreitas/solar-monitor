# Solar Monitor — Android + Web

Aplicativo responsivo de monitoramento fotovoltaico com Expo Router, React Native, TypeScript e Firebase Realtime Database. O mesmo repositório gera Android e Web.

## Instalação
```bash
npm install
npx expo install --fix
```
Copie `.env.example` para `.env` e preencha as variáveis Firebase. Não publique `.env` nem `google-services.json`.

## Firebase e autenticação
1. Habilite Google em Firebase Authentication.
2. Ative o Realtime Database e registre um app Web no Firebase.
3. Cadastre o domínio do Netlify em Firebase Authentication → Settings → Authorized domains.
4. Configure OAuth Web no Google Cloud.
5. Para Android, mantenha o pacote `br.com.solarmonitor.app`, o `google-services.json` local e SHA-1 cadastrado.

A Web usa Firebase Google Popup; Android continua usando Google Sign-In nativo.

## Acesso multiusuário por dispositivo

Cada equipamento possui um UUID e seus dados ficam isolados em `/devices/{device_id}/`. Vários usuários podem apontar para o mesmo UUID.

O app usa o UID do Firebase Authentication para validar o acesso em `/user-device-access/{uid}`. O cadastro administrativo por e-mail permanece em `/authorized-users/{email_com_pontos_substituidos_por_virgulas}`.

Exemplo de cadastro por e-mail:
```json
{
  "authorized-users": {
    "comercial,cnk@gmail,com": {
      "authorized": true,
      "device_id": "a83f9c2e-7b41-4d6a-91f0-2c8e5a7b1234"
    }
  }
}
```

Para cada usuário, cadastre também o registro de segurança usando o UID real obtido em Firebase Authentication:
```json
{
  "user-device-access": {
    "FIREBASE_AUTH_UID_DO_USUARIO": {
      "authorized": true,
      "device_id": "a83f9c2e-7b41-4d6a-91f0-2c8e5a7b1234"
    }
  }
}
```

Repita o mesmo `device_id` no registro de cada usuário que deve compartilhar o equipamento. Não use o e-mail como UID. Esses nós devem ser mantidos por um administrador confiável (por exemplo, Firebase Console ou backend administrativo), nunca pelo próprio app.

O nó `device-writers/{uid}/{device_id}` autoriza a conta autenticada do firmware a gravar naquele equipamento. Cadastre nele o UID da conta Firebase usada pelo ESP8266:
```json
{
  "device-writers": {
    "FIREBASE_AUTH_UID_DO_ESP8266": {
      "a83f9c2e-7b41-4d6a-91f0-2c8e5a7b1234": true
    }
  }
}
```

### Estrutura dos dados
```text
/
├── authorized-users/
├── user-device-access/
├── device-writers/
└── devices/
    └── {device_id}/
        ├── monitoramento-energia/
        ├── active-power/
        └── power-history/
```

**Migração necessária:** mova os dados atuais de `/monitoramento-energia`, `/active-power` e `/power-history` para dentro de `/devices/{UUID}/`. Atualize também o firmware ESP8266 para escrever nos mesmos caminhos. O app novo não lê mais os caminhos antigos na raiz.

### Regras do Realtime Database
O arquivo `database.rules.json` deste repositório contém um modelo inicial. Revise os UIDs e permissões para seu projeto antes de publicar. As regras:
- permitem que cada usuário leia somente seu próprio registro `user-device-access`;
- permitem leitura de `devices/{UUID}` somente quando o UID autenticado está autorizado e associado àquele UUID;
- permitem escrita de dados do equipamento somente para UIDs cadastrados em `device-writers`;
- bloqueiam escrita direta em `authorized-users`, `user-device-access` e `device-writers`.

Não publique regras permissivas como `".read": true` ou `".write": true`.

## Executar
Web: `npm run web`
Android: `npx expo run:android`

## Netlify
O `netlify.toml` define `npm run build:web` e publicação de `dist`. Configure no Netlify: `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_DATABASE_URL`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`.

## Android EAS
`eas build --platform android --profile preview`
`eas build --platform android --profile production`
