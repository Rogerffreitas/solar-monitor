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

A Web usa Firebase Google Popup; Android continua usando Google Sign-In nativo. Implementações separadas por arquivos `.web` e `.native`.

## Executar
Web: `npm run web`
Android: `npx expo run:android`

## Netlify
O `netlify.toml` define `npm run build:web` e publicação de `dist`. Importe `Rogerffreitas/solar-monitor` no Netlify e configure: `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_DATABASE_URL`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`.

## Dados
- `monitoramento-energia`: `potencia_ativa_kw`, `tensao_v`, `corrente_a`, `fator_potencia`, `last_update`
- `active-power/{DD-MM-YYYY}`: `energy_consumption`, `energy_injected`, `energy_metering`
- `power-history/{DD-MM-YYYY}/{HH:mm}`: `potencia`, `tensao`, `corrente`, `fator_potencia`

Potência negativa continua representando injeção líquida. Restrinja as regras do Firebase; nunca deixe o banco publicamente gravável.

## Android EAS
`eas build --platform android --profile preview`
`eas build --platform android --profile production`
