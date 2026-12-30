/**
 * The Liminal Archive — "Copy link" and "Cite this" buttons beside each publication
 */

(function () {
    async function copy(text, status, done) {
        status.textContent = '';
        try {
            await navigator.clipboard.writeText(text);
            status.textContent = done;
        } catch (err) {
            // Clipboard blocked by the browser: show the text so it can be copied by hand
            status.textContent = `Copying was blocked. Copy this instead: ${text}`;
        }
    }

    document.querySelectorAll('.publication-box').forEach(box => {
        const status = box.querySelector('.copy-status');
        const citation = box.querySelector('.citation');

        box.addEventListener('click', e => {
            const button = e.target.closest('[data-action]');
            if (!button) return;

            if (button.dataset.action === 'copy-link') {
                copy(box.querySelector('.pdf-link').href, status, 'Link copied.');
            } else if (button.dataset.action === 'cite') {
                citation.hidden = !citation.hidden;
                button.setAttribute('aria-expanded', String(!citation.hidden));
            } else if (button.dataset.action === 'copy-citation') {
                copy(box.querySelector('.citation-text').textContent.trim(), status, 'Citation copied.');
            }
        });
    });
})();
