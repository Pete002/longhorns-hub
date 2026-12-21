/* Settings for the Vikings Longhorns Hub. Bump `version` (and VERSION in sw.js) every release. */
var CONFIG = {
  version: '0.3.3',
  appName: 'Vikings Longhorns Hub',
  // Google Apps Script web app (Longhorns Hub Backend, in the "Longhorns Hub Data" Sheet). Empty = demo mode with made-up data.
  apiUrl: 'https://script.google.com/macros/s/AKfycbz3ghv3btT3Eatj5qpPa7VtnqNvXxcBZnZfsok8-5fOdR8tTjjBgL0jJQUxEqDKj-jYnQ/exec',
  demoPins: { club: '1234', admin: '9999' },

  // From Templates/Template_Flyer_Membership.docx
  join: {
    who: 'Over 35 and love Vikings rugby? You belong here.',
    fees: ['$30 for the year', '$50 clears everything - one payment wipes all past years owed and covers this year too'],
    perks: ['Drinks and a feed at our membership home games', 'First Friday drinks in Valhalla',
      'First call on the Long Lunch, Eastwood and Tathra', 'A say in how the club spends its money'],
    bank: { name: 'Vikings Longhorns', bsb: '641-800', account: '001146367' },
    reference: 'Your name and "subs"',
    contact: 'Or see the Treasurer: Peter Walsh 0439 945 967'
  },
  donate: [
    { title: 'Vikings Longhorns', text: 'Helps the Longhorns run events and look after Valhalla.',
      bank: { name: 'Vikings Longhorns', bsb: '641-800', account: '001146367' }, reference: 'Your name and "donation"' },
    { title: 'the Vikings Juniors', board: true, text: 'Support the next generation of Vikings. Paid into the Longhorns account and passed on to the Juniors.',
      bank: { name: 'Vikings Longhorns', bsb: '641-800', account: '001146367' }, reference: 'Your name and "Juniors board donation"' }
  ],
  // The supporters board on the Support page. Names come from the "Juniors Board" tab in the Sheet.
  // The levels are worked out from the amount there: Gold $500+, Silver $250+ (change both here and in Code.gs donors()).
  juniorsBoard: {
    title: 'Juniors Supporters',
    sub: '70th year · 2027',
    thanks: 'Thank you for backing the next generation of Vikings',
    levels: 'Gold $500 or more · Silver $250 or more · Supporter any amount.'
  }
};
