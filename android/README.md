# App Android (APK)

O app abre o site publicado em tela cheia (Trusted Web Activity, usando o Chrome do celular).
Por isso, **mudanças no site chegam no app sozinhas**; só é preciso gerar outro APK para mudar
o nome, o ícone ou o endereço.

- **Sem internet:** o app abre com os arquivos guardados no aparelho (`life-dashboard/public/sw.js`)
  e as mudanças são enviadas quando a conexão volta (`life-dashboard/src/lib/syncEngine.js`).
  O primeiro acesso precisa de internet, para entrar na conta.
- **Ligação com o site:** `life-dashboard/public/.well-known/assetlinks.json` tem a impressão digital
  (pública) da chave que assina o app. Com outra chave, o app abre com a barra de endereço.

## Gerar o APK

Funciona no Android 7 ou mais novo. Precisa de JDK 21, Gradle 9 e Android SDK (platform 36 e build-tools 36.0.0). A chave e a senha
ficam fora do repositório:

```bash
export ANDROID_HOME=/caminho/do/sdk
export VF_KEYSTORE=/caminho/vida-financeira.jks
export VF_KEYSTORE_PASSWORD=...
gradle -p android assembleRelease
```

O arquivo sai em `android/app/build/outputs/apk/release/app-release.apk`.
Para oferecer a versão nova no site, copie esse arquivo para `life-dashboard/public/vida-financeira.apk` e
atualize a versão em `life-dashboard/src/components/app/GetAppWidget.jsx`.

Aumente `versionCode` e `versionName` em `app/build.gradle` a cada versão nova.
