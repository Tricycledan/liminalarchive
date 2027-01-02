/**
 * The Liminal Archive — "Copy link" and "Cite this" buttons beside each publication
 *
 * Load this on every page that has these buttons. To add a publication, copy a whole
 * .publication-box from mysticism.html and give its .citation a new id, matching the
 * aria-controls of its "Cite this" button. The label in square brackets is the section,
 * then the type of document: [Mysticism · Tractus]. Use the same label under Recent
 * Additions in index.html and in the "category" in titles.json, and add the PDF to
 * sitemap.xml.
 */

(function () {
    async function copy(text, status, done) {
        if (status) status.textContent = '';
        try {
            await navigator.clipboard.writeText(text);
            if (status) status.textContent = done;
        } catch (err) {
            console.error('[Publications] Copy failed:', err);
            // Clipboard blocked by the browser: show the text so it can be copied by hand
            if (status) status.textContent = `Copying was blocked. Copy this instead: ${text}`;
        }
    }

    document.querySelectorAll('.publication-box').forEach(box => {
        const status = box.querySelector('.copy-status');
        const citation = box.querySelector('.citation');

        box.addEventListener('click', e => {
            const button = e.target.closest('[data-action]');
            if (!button || !box.contains(button)) return;

            if (button.dataset.action === 'copy-link') {
                const pdfLink = box.querySelector('.pdf-link');
                if (pdfLink) copy(pdfLink.href, status, 'Link copied.');
            } else if (button.dataset.action === 'cite') {
                if (!citation) return;
                citation.hidden = !citation.hidden;
                button.setAttribute('aria-expanded', String(!citation.hidden));
            } else if (button.dataset.action === 'copy-citation') {
                const citationText = box.querySelector('.citation-text');
                if (citationText) copy(citationText.textContent.trim(), status, 'Citation copied.');
            }
        });
    });
})();
