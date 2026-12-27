(() => {
  const messages = {
    uk: {
      title:"FB-to-HumHub Reposter PRO",settingsTitle:"Налаштування",accessTitle:"Пробний період і покупка",adText:"Інші інструменти для вашої спільноти HumHub:",adLink:"UAServer",loadingSpaces:"Завантаження просторів…",noSpaces:"Не вдалося отримати доступні простори HumHub.",spaceId:"ID простору: {id}",testOk:"Підключення успішне. Знайдено просторів: {count}.",testOkNoSpaces:"Підключення успішне, але список просторів недоступний.",trial:"Безкоштовний пробний період — 24 години",notStarted:"Не розпочато",
      trialStart:"Почнеться після збереження налаштувань та успішної перевірки підключення HumHub.",
      trialExpired:"Пробний період завершився",buyContinue:"Придбайте PRO, щоб продовжити публікацію.",
      remaining:"Залишилося (години : хвилини : секунди).",proOff:"PRO не активовано",proChecking:"Перевірка статусу PRO...",
      purchaseEmail:"Email для покупки:",emailPlaceholder:"Email, використаний під час оплати",
      activate:"Перевірити оплату й активувати PRO",emailHint:"Вкажіть ту саму адресу email, яку ви ввели під час оплати у Freemius. Ліцензійний ключ не потрібен.",
      checkingServer:"Перевірка оплати через UAServer...",active:"PRO активовано ✓",paidLifetime:"Оплату підтверджено. Довічний доступ PRO активний.",
      buy:"Придбати PRO — $39 назавжди",feedback:"Є питання? Напишіть нам у приватні повідомлення Facebook",
      product:"Сторінка продукту та завантаження",site:"Адреса вашого сайту HumHub:",sitePlaceholder:"https://your-community.com",
      httpsHint:"Вкажіть HTTPS-адресу без /api/v1.",token:"API Bearer Token:",tokenPlaceholder:"Вставте API-токен HumHub",
      spaces:"Простори HumHub (ID = Назва):",spacesPlaceholder:"12 = Новини\n15 = Цікаві дописи",
      spacesHint:"Вказуйте ID простору, а не contentcontainer_id.",save:"Зберегти налаштування",test:"Перевірити підключення HumHub",
      language:"Мова інтерфейсу:",auto:"Як у Windows / Chrome",saved:"Налаштування збережено. Тепер натисніть «Перевірити підключення HumHub».",
      testWait:"Перевірка HumHub API...",testOk:"Підключення успішне. Ваш 24-годинний пробний період розпочався.",
      connectedAs:"Підключено як: ",connectionError:"Помилка підключення:",enterEmail:"Введіть email, використаний під час покупки.",
      paymentWait:"Перевіряємо оплату через UAServer...",paid:"Оплату підтверджено. Довічний доступ PRO активовано для цієї інсталяції HumHub.",
      paidSimple:"Оплату підтверджено. PRO активовано.",purchaseNotFound:"Оплату ще не підтверджено. Перевірте статус платежу й повторіть спробу.",
      invalidUrl:"Введіть коректну HTTPS-адресу HumHub, наприклад https://your-community.com",enterToken:"Введіть API Bearer Token.",permissionDenied:"Доступ до цього сайту не надано.",unknownError:"Невідома помилка",button:"Додати на сайт",saveReel:"Зберегти Reels",addToSite:"Додати на {site}",aria:"Опублікувати цей допис на {site}",storageError:"Помилка сховища",configure:"Налаштуйте HumHub",
      addSpaces:"Додайте простори",gettingPost:"Отримання допису...",publishing:"Публікація у «{name}»...",
      published:"Опубліковано у «{name}» ✓",publishError:"Не вдалося опублікувати в HumHub."
    },
    en: {
      title:"FB-to-HumHub Reposter PRO",settingsTitle:"Settings",accessTitle:"Trial and purchase",adText:"More tools for your HumHub community:",adLink:"UAServer",loadingSpaces:"Loading spaces…",noSpaces:"Could not retrieve accessible HumHub spaces.",spaceId:"Space ID: {id}",testOk:"Connection successful. Spaces found: {count}.",testOkNoSpaces:"Connection successful, but the spaces list is unavailable.",trial:"24-hour free trial",notStarted:"Not started",
      trialStart:"Starts after saving settings and successfully testing the HumHub connection.",
      trialExpired:"Trial expired",buyContinue:"Purchase PRO to continue publishing.",
      remaining:"Time remaining (hours : minutes : seconds).",proOff:"PRO is not activated",proChecking:"Checking PRO status...",
      purchaseEmail:"Purchase email:",emailPlaceholder:"The email used at checkout",
      activate:"Check payment & Activate PRO",emailHint:"Use the same email address you entered at Freemius checkout. No license key is needed.",
      checkingServer:"Checking purchase status with UAServer...",active:"PRO activated ✓",paidLifetime:"Payment confirmed. Lifetime PRO is active.",
      buy:"Buy PRO — $39 Lifetime",feedback:"Have a question? Send us a private message on Facebook",
      product:"Product page & downloads",site:"Your HumHub website URL:",sitePlaceholder:"https://your-community.com",
      httpsHint:"Use the HTTPS address without /api/v1.",token:"API Bearer Token:",tokenPlaceholder:"Paste your HumHub API token",
      spaces:"HumHub spaces (ID = Name):",spacesPlaceholder:"12 = News\n15 = Interesting posts",
      spacesHint:"Enter the Space ID, not the contentcontainer_id.",save:"Save settings",test:"Test HumHub connection",
      language:"Interface language:",auto:"Follow Windows / Chrome",saved:"Settings saved. Now click “Test HumHub connection”.",
      testWait:"Testing HumHub API...",testOk:"Connection successful. Your 24-hour trial is now active.",
      connectedAs:"Connected as: ",connectionError:"Connection error:",enterEmail:"Enter the email address used for your purchase.",
      paymentWait:"Checking your payment with UAServer...",paid:"Payment confirmed. Lifetime PRO is active for this HumHub installation.",
      paidSimple:"Payment confirmed. PRO is now active.",purchaseNotFound:"Payment has not been confirmed yet. Check the payment status and try again.",
      invalidUrl:"Enter a valid HTTPS HumHub URL, for example https://your-community.com",enterToken:"Enter your API Bearer Token.",permissionDenied:"Permission to connect to this website was not granted.",unknownError:"Unknown error",button:"Add to site",saveReel:"Save Reel",addToSite:"Add to {site}",aria:"Publish this post to {site}",storageError:"Storage error",configure:"Configure HumHub",
      addSpaces:"Add spaces",gettingPost:"Getting post...",publishing:"Publishing to “{name}”...",
      published:"Published to “{name}” ✓",publishError:"Could not publish to HumHub."
    },
    de: {
      title:"FB-to-HumHub Reposter PRO",settingsTitle:"Einstellungen",accessTitle:"Testphase und Kauf",adText:"Weitere Tools für Ihre HumHub-Community:",adLink:"UAServer",loadingSpaces:"Spaces werden geladen…",noSpaces:"Zugängliche HumHub-Spaces konnten nicht geladen werden.",spaceId:"Space-ID: {id}",testOk:"Verbindung erfolgreich. Gefundene Spaces: {count}.",testOkNoSpaces:"Verbindung erfolgreich, aber die Space-Liste ist nicht verfügbar.",trial:"24 Stunden kostenlos testen",notStarted:"Nicht gestartet",
      trialStart:"Beginnt nach dem Speichern der Einstellungen und einem erfolgreichen Verbindungstest mit HumHub.",
      trialExpired:"Testzeitraum abgelaufen",buyContinue:"Kaufen Sie PRO, um weiter zu veröffentlichen.",
      remaining:"Verbleibende Zeit (Stunden : Minuten : Sekunden).",proOff:"PRO ist nicht aktiviert",proChecking:"PRO-Status wird geprüft...",
      purchaseEmail:"E-Mail für den Kauf:",emailPlaceholder:"Beim Kauf verwendete E-Mail-Adresse",
      activate:"Zahlung prüfen & PRO aktivieren",emailHint:"Verwenden Sie dieselbe E-Mail-Adresse wie beim Freemius-Kauf. Kein Lizenzschlüssel erforderlich.",
      checkingServer:"Kaufstatus wird bei UAServer geprüft...",active:"PRO aktiviert ✓",paidLifetime:"Zahlung bestätigt. PRO mit lebenslangem Zugriff ist aktiv.",
      buy:"PRO kaufen — $39 lebenslang",feedback:"Fragen? Senden Sie uns eine private Nachricht auf Facebook",
      product:"Produktseite & Downloads",site:"URL Ihrer HumHub-Website:",sitePlaceholder:"https://your-community.com",
      httpsHint:"Verwenden Sie die HTTPS-Adresse ohne /api/v1.",token:"API-Bearer-Token:",tokenPlaceholder:"HumHub-API-Token einfügen",
      spaces:"HumHub-Spaces (ID = Name):",spacesPlaceholder:"12 = Neuigkeiten\n15 = Interessante Beiträge",
      spacesHint:"Geben Sie die Space-ID ein, nicht contentcontainer_id.",save:"Einstellungen speichern",test:"HumHub-Verbindung testen",
      language:"Oberflächensprache:",auto:"Windows / Chrome verwenden",saved:"Einstellungen gespeichert. Klicken Sie jetzt auf „HumHub-Verbindung testen“.",
      testWait:"HumHub-API wird getestet...",testOk:"Verbindung erfolgreich. Ihr 24-Stunden-Testzeitraum hat begonnen.",
      connectedAs:"Verbunden als: ",connectionError:"Verbindungsfehler:",enterEmail:"Geben Sie die beim Kauf verwendete E-Mail-Adresse ein.",
      paymentWait:"Zahlung wird bei UAServer geprüft...",paid:"Zahlung bestätigt. PRO ist für diese HumHub-Installation lebenslang aktiv.",
      paidSimple:"Zahlung bestätigt. PRO ist jetzt aktiv.",purchaseNotFound:"Zahlung noch nicht bestätigt. Prüfen Sie den Zahlungsstatus und versuchen Sie es erneut.",
      invalidUrl:"Geben Sie eine gültige HTTPS-HumHub-URL ein, z. B. https://your-community.com",enterToken:"Geben Sie Ihr API-Bearer-Token ein.",permissionDenied:"Die Berechtigung zum Verbinden mit dieser Website wurde nicht erteilt.",unknownError:"Unbekannter Fehler",button:"Zur Website hinzufügen",saveReel:"Reel speichern",addToSite:"Zu {site} hinzufügen",aria:"Diesen Beitrag auf {site} veröffentlichen",storageError:"Speicherfehler",configure:"HumHub konfigurieren",
      addSpaces:"Spaces hinzufügen",gettingPost:"Beitrag wird geladen...",publishing:"Veröffentlichung in „{name}“...",
      published:"In „{name}“ veröffentlicht ✓",publishError:"Veröffentlichung auf HumHub fehlgeschlagen."
    },
    fr: {
      title:"FB-to-HumHub Reposter PRO",settingsTitle:"Paramètres",accessTitle:"Essai et achat",adText:"Plus d’outils pour votre communauté HumHub :",adLink:"UAServer",loadingSpaces:"Chargement des espaces…",noSpaces:"Impossible de récupérer les espaces HumHub accessibles.",spaceId:"ID de l’espace : {id}",testOk:"Connexion réussie. Espaces trouvés : {count}.",testOkNoSpaces:"Connexion réussie, mais la liste des espaces est indisponible.",trial:"Essai gratuit de 24 heures",notStarted:"Non démarré",
      trialStart:"Commence après l’enregistrement des paramètres et un test de connexion HumHub réussi.",
      trialExpired:"Période d’essai terminée",buyContinue:"Achetez PRO pour continuer à publier.",
      remaining:"Temps restant (heures : minutes : secondes).",proOff:"PRO n’est pas activé",proChecking:"Vérification du statut PRO...",
      purchaseEmail:"E-mail d’achat :",emailPlaceholder:"Adresse e-mail utilisée lors du paiement",
      activate:"Vérifier le paiement et activer PRO",emailHint:"Utilisez la même adresse e-mail que lors du paiement Freemius. Aucune clé de licence n’est nécessaire.",
      checkingServer:"Vérification de l’achat auprès de UAServer...",active:"PRO activé ✓",paidLifetime:"Paiement confirmé. PRO à vie est actif.",
      buy:"Acheter PRO — 39 $ à vie",feedback:"Une question ? Envoyez-nous un message privé sur Facebook",
      product:"Page du produit et téléchargements",site:"URL de votre site HumHub :",sitePlaceholder:"https://your-community.com",
      httpsHint:"Utilisez l’adresse HTTPS sans /api/v1.",token:"Jeton API Bearer :",tokenPlaceholder:"Collez votre jeton API HumHub",
      spaces:"Espaces HumHub (ID = Nom) :",spacesPlaceholder:"12 = Actualités\n15 = Publications intéressantes",
      spacesHint:"Saisissez l’ID de l’espace, pas le contentcontainer_id.",save:"Enregistrer les paramètres",test:"Tester la connexion HumHub",
      language:"Langue de l’interface :",auto:"Selon Windows / Chrome",saved:"Paramètres enregistrés. Cliquez maintenant sur « Tester la connexion HumHub ».",
      testWait:"Test de l’API HumHub...",testOk:"Connexion réussie. Votre essai de 24 heures a commencé.",
      connectedAs:"Connecté en tant que : ",connectionError:"Erreur de connexion :",enterEmail:"Saisissez l’adresse e-mail utilisée pour votre achat.",
      paymentWait:"Vérification du paiement auprès de UAServer...",paid:"Paiement confirmé. PRO à vie est actif pour cette installation HumHub.",
      paidSimple:"Paiement confirmé. PRO est maintenant actif.",purchaseNotFound:"Paiement pas encore confirmé. Vérifiez le statut du paiement et réessayez.",
      invalidUrl:"Saisissez une URL HumHub HTTPS valide, par exemple https://your-community.com",enterToken:"Saisissez votre jeton API Bearer.",permissionDenied:"L’autorisation de connexion à ce site n’a pas été accordée.",unknownError:"Erreur inconnue",button:"Ajouter au site",saveReel:"Enregistrer le Reel",addToSite:"Ajouter à {site}",aria:"Publier cette publication sur {site}",storageError:"Erreur de stockage",configure:"Configurez HumHub",
      addSpaces:"Ajoutez des espaces",gettingPost:"Récupération de la publication...",publishing:"Publication dans « {name} »...",
      published:"Publié dans « {name} » ✓",publishError:"Impossible de publier sur HumHub."
    }
  };
  const supported = ['uk','en','de','fr'];
  function systemLanguage() {
    const raw = (chrome.i18n && chrome.i18n.getUILanguage ? chrome.i18n.getUILanguage() : navigator.language || 'en').toLowerCase();
    const short = raw.split('-')[0];
    return supported.includes(short) ? short : 'en';
  }
  function getLanguage(callback) {
    chrome.storage.local.get(['preferredLanguage'], data => callback(
      supported.includes(data.preferredLanguage) ? data.preferredLanguage : systemLanguage()
    ));
  }
  function t(key, language, vars) {
    const lang = supported.includes(language) ? language : 'en';
    let value = messages[lang][key] || messages.en[key] || key;
    if (vars) Object.keys(vars).forEach(k => { value = value.replaceAll('{' + k + '}', vars[k]); });
    return value;
  }
  globalThis.HHLocale = { supported, systemLanguage, getLanguage, t };
})();