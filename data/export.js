/* EXPORT
   The columns of the Excel file, from left to right. Change a title, move a line to move its column,
   or take a line out to leave the column out. Then raise the number after data/export.js?v= in index.html.

   Keep each value as it is: it says what goes in the column. width is in characters. */
const EXPORT = [
    { title: 'Shipment', value: 'shipment', width: 30 },
    { title: 'Arrival date', value: 'arrived', width: 14 },
    { title: 'Whole or split', value: 'load', width: 15 },
    { title: 'Weight to storage (lb)', value: 'storage', width: 22 },
    { title: 'Total weight (lb)', value: 'total', width: 18 },
    { title: 'Heavy weight (lb)', value: 'heavy', width: 18 },
    { title: 'SIT', value: 'status', width: 12 },
    { title: 'Submitted for SIT', value: 'submitted', width: 18 },
    { title: 'SIT approved', value: 'approved', width: 14 }
];

/* The name of the file. {today} is the date, such as 2027-01-31 */
const EXPORT_FILE = 'SIT cleared {today}';
