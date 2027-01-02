/**
 * The Liminal Archive — Archive menu
 *
 * Opens and closes the menu by click, tap or keyboard.
 * Hovering with a mouse still opens it through CSS.
 *
 * Also keeps the year in the footer current.
 */

(function () {
    const year = document.querySelector('.current-year');
    if (year) year.textContent = Math.max(2025, new Date().getFullYear());

    const toggle = document.querySelector('.menu-toggle');
    if (!toggle) return;

    const item = toggle.parentElement;

    function setOpen(open) {
        item.classList.toggle('menu-open', open);
        toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', () => {
        setOpen(!item.classList.contains('menu-open'));
    });

    // iPhones don't always send "click" for blank areas
    document.addEventListener('pointerdown', e => {
        if (item.classList.contains('menu-open') && !item.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !item.classList.contains('menu-open')) return;
        if (item.contains(document.activeElement)) toggle.focus();
        setOpen(false);
    });

    // Close when keyboard focus moves on to something outside the menu
    item.addEventListener('focusout', e => {
        if (e.relatedTarget && !item.contains(e.relatedTarget)) setOpen(false);
    });
})();
