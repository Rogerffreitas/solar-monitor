# Solar Monitor — Expo Android

Aplicativo de monitoramento fotovoltaico com Expo Router, TypeScript, Firebase Realtime Database, autenticação Google e EAS Build.

## Pré-requisitos
- Node.js LTS e npm
- Conta Expo (https://expo.dev/)
- Projeto Firebase com Realtime Database e Authentication
- Projeto Google Cloud com OAuth 2.0

## Instalação
```bash
npm install
npx expo install --fix
```
Copie `.env.example` para `.env` e preencha as variáveis Firebase e `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.

## Configuração Firebase e Google
1. Habilite Google em Firebase Authentication.
2. Ative o Realtime Database e registre um app Web para obter as variáveis de ambiente.
3. Registre o app Android com o pacote `br.com.solarmonitor.app`.
4. Baixe `google-services.json` e coloque na raiz do projeto (não o publique).
5. Configure OAuth 2.0 no Google Cloud. Cadastre o SHA-1 do certificado Android/EAS no Firebase.
6. O Google Sign-In usa módulo nativo e requer development build; não funciona no Expo Go.

## Estrutura esperada do Realtime Database
- `monitoramento-energia`: `potencia_ativa_kw`, `tensao_v`, `corrente_a`, `fator_potencia`, `last_update`
- `active-power/{DD-MM-YYYY}`: `energy_consumption`, `energy_injected`, `energy_metering`
- `power-history/{DD-MM-YYYY}/{HH:mm}`: `potencia`, `tensao`, `corrente`, `fator_potencia`

O app escuta a raiz do banco para compatibilidade com a estrutura atual. Restrinja as regras do Firebase; nunca deixe o banco publicamente gravável.

## Executar
```bash
npx expo start
```
Para gerar APK de testes:
```bash
eas build --platform android --profile preview
```
Para gerar AAB de produção:
```bash
eas build --platform android --profile production
```

## Observações
Os gráficos mostram apenas os registros existentes no banco. Sem dados históricos, o app não cria valores artificiais. Valide caminhos, regras de segurança e OAuth em um development build Android antes da distribuição.
