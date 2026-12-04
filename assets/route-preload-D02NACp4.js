// Avtomatik yaratilgan (scripts/route-preload.ts) — sahifa bo'lagini index.js bilan parallel yuklash
(function () {
  try {
    var map = {"app":["assets/App-Dj--5L9i.js","assets/App-C-eigBlk.css","assets/cx-yx9ijdkv.js","assets/navigation-BtbF_V2x.js","assets/useAuth-AtIzpxqx.js","assets/format-CaS488le.js","assets/Toast-fxast6s-.js","assets/Input-Dt-e3uzU.js","assets/groups-BzaXsXKs.js","assets/analytics-BoXZ5woh.js","assets/list-Br8Xu8hv.js","assets/phone-DD5iHCf9.js","assets/searchText-DxbNQMvb.js","assets/subscription.service-BbVV-cfH.js","assets/plans-CC1WiW2W.js","assets/audit.service-TYvE2tte.js","assets/attribution-sgk9YGrB.js","assets/BrandMark-0gwmKm5f.js","assets/glossary-_td8XC4m.js","assets/LanguageSwitch-jRcuNUvR.js","assets/support-BoFZWK8n.js","assets/config-Kom8nLuY.js"],"owner":["assets/OwnerConsole-ByPDYhik.js","assets/landing-r8-Ue6Xl.css","assets/cx-yx9ijdkv.js","assets/navigation-BtbF_V2x.js","assets/format-CaS488le.js","assets/Toast-fxast6s-.js","assets/Input-Dt-e3uzU.js","assets/plans-CC1WiW2W.js","assets/config-Kom8nLuY.js","assets/supabase-DToDj08e.js"],"legal":["assets/LegalPage-DKs4IT3z.js","assets/landing-r8-Ue6Xl.css","assets/cx-yx9ijdkv.js","assets/BrandMark-0gwmKm5f.js","assets/navigation-BtbF_V2x.js","assets/LanguageSwitch-jRcuNUvR.js","assets/support-BoFZWK8n.js","assets/analytics-C9AJ8HrA.js"],"landing":["assets/LandingPage-Bkj3lt19.js","assets/landing-r8-Ue6Xl.css","assets/cx-yx9ijdkv.js","assets/navigation-BtbF_V2x.js","assets/format-CaS488le.js","assets/plans-CC1WiW2W.js","assets/BrandMark-0gwmKm5f.js","assets/LanguageSwitch-jRcuNUvR.js","assets/support-BoFZWK8n.js","assets/config-Kom8nLuY.js","assets/apply-R7csnd7b.js","assets/phone-DD5iHCf9.js","assets/analytics-C9AJ8HrA.js"],"notfound":["assets/NotFoundPage-P-hl1DL_.js","assets/cx-yx9ijdkv.js","assets/LanguageSwitch-jRcuNUvR.js"],"parent":["assets/ParentPage-Ct7vW_qz.js","assets/landing-r8-Ue6Xl.css","assets/cx-yx9ijdkv.js","assets/format-CaS488le.js","assets/BrandMark-0gwmKm5f.js","assets/navigation-BtbF_V2x.js","assets/LanguageSwitch-jRcuNUvR.js","assets/config-Kom8nLuY.js"],"verify":["assets/VerifyPage-BBukkN_c.js","assets/landing-r8-Ue6Xl.css","assets/cx-yx9ijdkv.js","assets/BrandMark-0gwmKm5f.js","assets/navigation-BtbF_V2x.js","assets/LanguageSwitch-jRcuNUvR.js","assets/config-Kom8nLuY.js"],"ru":["assets/ru-832b3z8H.js"]}
    var base = new URL('..', document.currentScript.src).pathname
    var rest = location.pathname.indexOf(base) === 0 ? location.pathname.slice(base.length) : location.pathname.replace(/^\/+/, '')
    var first = rest.split('/')[0].toLowerCase()
    var route = first === 'app' ? 'app' : first === 'owner' ? 'owner' : first === 'parent' ? 'parent' : first === 'verify' ? 'verify' : first === 'privacy' || first === 'terms' ? 'legal' : first === '' || first === 'index.html' ? 'landing' : 'notfound'
    var files = (map[route] || []).slice()
    if (localStorage.getItem('apex:lang') === '"ru"') files = (map.ru || []).concat(files)
    for (var i = 0; i < files.length; i++) {
      var link = document.createElement('link')
      if (/\.css$/.test(files[i])) {
        // Faqat oldindan yuklash: Vite bo'lakni ulaganda o'zi qo'llaydi (keshdan)
        link.rel = 'preload'
        link.as = 'style'
      } else {
        link.rel = 'modulepreload'
        link.crossOrigin = ''
      }
      link.href = base + files[i]
      document.head.appendChild(link)
    }
  } catch (e) {
    // Oldindan yuklash — faqat tezlashtirish; xato bo'lsa sahifa odatdagidek yuklanadi
  }
})()
