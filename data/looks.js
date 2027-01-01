/* COLORS
   The color sets in the Colors panel, in this order. Each one is only two colors:
     next   the highlighter: the box that says what to do now
     page   the background behind the list and the card
   The cards, the words, the lines and the dark version are worked out from these two in js/look.js.

   To add a set, copy a line and change it. To take one out, delete its line. The first one is what a new visitor sees.
   Then raise the number after data/looks.js?v= in index.html. */
const LOOKS = [
    { id: 'yellow', name: 'Yellow', next: '#ffe45c', page: '#ededeb' },
    { id: 'sky', name: 'Sky', next: '#a3d5ff', page: '#e3ebf2' },
    { id: 'mint', name: 'Mint', next: '#a2e8b9', page: '#e3ece5' },
    { id: 'peach', name: 'Peach', next: '#ffbd99', page: '#f3e8e1' },
    { id: 'lilac', name: 'Lilac', next: '#d2c0ff', page: '#e9e6f2' },
    { id: 'navy', name: 'Navy', next: '#ffc94d', page: '#20304f' },
    { id: 'carton', name: 'Carton', next: '#9fd3e8', page: '#c9a67a' },
    { id: 'safety', name: 'Safety', next: '#ff9147', page: '#41464a' },
    { id: 'gray', name: 'Gray', next: '#d0d0d0', page: '#ebebeb' }
];
