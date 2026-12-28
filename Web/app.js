const tg = window.Telegram.WebApp;

tg.ready();
tg.expand();

const monetagButton =
document.getElementById("monetagButton");

const adsgramButton =
document.getElementById("adsgramButton");

const statusBox =
document.getElementById("status");

let config = {};
let adsgramController = null;


function status(message) {
    statusBox.innerText = message;
}


async function loadConfig() {

    const response = await fetch("/config");

    if (!response.ok) {
        throw new Error("Configuration loading failed");
    }

    config = await response.json();
}


async function showMonetag() {

    status("Loading Monetag...");

    monetagButton.disabled = true;

    try {

        if (!config.monetagSdkUrl ||
            !config.monetagZoneId) {

            throw new Error(
                "Monetag SDK URL or Zone ID is missing."
            );
        }

        const zone = config.monetagZoneId;

        if (!window[`show_${zone}`]) {

            await new Promise((resolve, reject) => {

                const script =
                document.createElement("script");

                script.src = config.monetagSdkUrl;
                script.async = true;

                script.dataset.zone = zone;
                script.dataset.sdk = `show_${zone}`;

                script.onload = resolve;
                script.onerror = reject;

                document.head.appendChild(script);

            });

        }

        const showAd = window[`show_${zone}`];

        if (typeof showAd !== "function") {
            throw new Error("Monetag SDK function unavailable.");
        }

        await showAd();

        status("Monetag ad session finished.");

    } catch (error) {

        console.error(error);

        status(error.message || "Monetag unavailable.");

    } finally {

        monetagButton.disabled = false;

    }
}


async function showAdsgram() {

    status("Loading AdsGram...");

    adsgramButton.disabled = true;

    try {

        if (!config.adsgramBlockId) {
            throw new Error("AdsGram Block ID is missing.");
        }

        if (!window.Adsgram) {
            throw new Error("AdsGram SDK unavailable.");
        }

        if (!adsgramController) {

            adsgramController = window.Adsgram.init({
                blockId: config.adsgramBlockId
            });

        }

        const result =
        await adsgramController.show();

        if (result && result.done) {

            status("AdsGram ad completed.");

        } else {

            status("Ad was not completed.");

        }

    } catch (error) {

        console.error(error);

        status("AdsGram ad unavailable.");

    } finally {

        adsgramButton.disabled = false;

    }
}


monetagButton.addEventListener(
    "click",
    showMonetag
);


adsgramButton.addEventListener(
    "click",
    showAdsgram
);


loadConfig()
.then(() => {

    status("Advertising networks configuration loaded.");

})
.catch(error => {

    console.error(error);

    status("Could not load advertising configuration.");

});
