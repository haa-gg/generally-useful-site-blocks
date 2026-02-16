document.addEventListener('DOMContentLoaded', () => {
    const carousels = document.querySelectorAll('.gusb-logo-carousel');

    carousels.forEach(carousel => {
        if (typeof Splide !== 'undefined') {
            new Splide(carousel).mount();
        } else {
            console.error('Splide.js is not loaded.');
        }
    });
});
