/**
 * The Liminal Archive — reading page buttons: "Copy link" and "Cite this"
 */

(function () {
    const status = document.getElementById('copyStatus');
    const copyLink = document.getElementById('copyLink');
    const citeToggle = document.getElementById('citeToggle');
    const citation = document.getElementById('citation');
    const citationText = document.getElementById('citationText');
    const copyCitation = document.getElementById('copyCitation');
    if (!status || !copyLink || !citeToggle || !citation || !citationText || !copyCitation) return;

    async function copy(text, done) {
        status.textContent = '';
        try {
            await navigator.clipboard.writeText(text);
            status.textContent = done;
        } catch (err) {
            // Clipboard blocked by the browser: show the text so it can be copied by hand
            status.textContent = `Copying was blocked. Copy this instead: ${text}`;
        }
    }

    copyLink.addEventListener('click', () => {
        copy(document.querySelector('link[rel="canonical"]').href, 'Link copied.');
    });

    citeToggle.addEventListener('click', () => {
        citation.hidden = !citation.hidden;
        citeToggle.setAttribute('aria-expanded', String(!citation.hidden));
    });

    copyCitation.addEventListener('click', () => {
        copy(citationText.textContent.trim(), 'Citation copied.');
    });
})();
