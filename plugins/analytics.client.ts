export default defineNuxtPlugin((nuxtApp) => {
    const config = useRuntimeConfig()

    useHead({
        script: [
            // Google Analytics
            config.public.googleAnalyticsId ? {
                src: `https://www.googletagmanager.com/gtag/js?id=${config.public.googleAnalyticsId}`,
                async: true
            } : {},
            config.public.googleAnalyticsId ? {
                innerHTML: `
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${config.public.googleAnalyticsId}');
        `,
                type: 'text/javascript'
            } : {},
            // Google AdSense
            config.public.googleAdsenseId ? {
                src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.public.googleAdsenseId}`,
                async: true,
                crossorigin: 'anonymous'
            } : {}
        ].filter(s => s.src || s.innerHTML)
    })
})
