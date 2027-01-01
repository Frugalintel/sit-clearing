/* STEPS
   The words on a card, in the order the work is done. Edit the wording between the quotes,
   then raise the number after data/steps.js?v= in index.html.

   Each step has one or more checks. A check is a box (one button), a choice (one button for each answer),
   a weight (a field) or a date. Its words:
     ask      the question or the thing to do
     wait     what follows "Waiting on" while someone else has to act
     late     what it asks instead once the wait has taken too long
     hint     a short line under it
     button   the button of a box
     options  the buttons of a choice
     other    one more button, and what pressing it notes down
     label    its name when you open a finished step to change it
     fact     what the card says once it is done. For a choice, one for each answer

   Filled in for you: {load} is whole or split, {weight} the weight entered, {net} the weight going to
   storage, {hauler} the weight from the hauler, and {value} the weight typed in that check.
   {arrived}, {submitted} and {approved} are the dates of those, and {today} is today.

   Keep each id as it is: it ties the words to their rule in js/rules.js and to the cards already saved. */
const STEPS = [
    {
        title: 'Arrival',
        checks: [
            { id: 'arrived', kind: 'box', wait: 'the shipment to arrive', button: 'It has arrived', hint: 'Its arrival date is set to today, {today}', label: 'It has arrived', fact: 'Arrived {arrived}' },
            { id: 'arrivedOn', kind: 'date', ask: 'What date did it arrive?', hint: 'It is arrived in DPS on this date', label: 'Arrival date' }
        ]
    },
    {
        title: 'Weight',
        checks: [
            { id: 'notEntered', kind: 'box', label: 'The weight was not entered', fact: 'Was not entered' },
            {
                id: 'weight', kind: 'weight', ask: 'What weight is entered?', label: 'Weight entered', fact: '{value} lb',
                other: { text: 'It is not entered', set: { notEntered: true } }
            },
            {
                id: 'docs', kind: 'choice', ask: 'Can docs enter it within 30 minutes?', hint: 'Ask the docs team if they have the weight', label: 'Can docs enter it within 30 minutes?',
                options: { yes: 'Yes', no: 'No' }
            },
            {
                id: 'docsWeight', kind: 'weight', wait: 'docs to enter the weight', late: 'Docs has had 30 minutes. Is it in?', label: 'Weight docs entered', fact: 'docs entered {value} lb',
                other: { text: 'They could not', set: { docs: 'no' } }
            },
            {
                id: 'haulerWeight', kind: 'weight', ask: 'Ask the hauler for the weight', wait: 'the weight from the hauler', label: 'Weight from the hauler', fact: '{value} lb from the hauler',
                other: { text: 'Asked, waiting on it', set: { haulerAsked: true } }
            },
            { id: 'entered', kind: 'box', ask: 'Enter the weight yourself: {hauler} lb', button: 'Entered', label: 'You entered the weight' },
            {
                id: 'load', kind: 'choice', ask: 'Is it a whole or a split?', hint: 'A split has another portion arriving later', label: 'Whole or split',
                options: { whole: 'Whole', split: 'Split' }, fact: { whole: 'whole', split: 'split' }
            },
            {
                id: 'allPortions', kind: 'choice', ask: 'Does {weight} lb include all portions?', label: 'Does the weight include all portions?',
                options: { yes: 'Yes', no: 'No' }
            },
            { id: 'flagged', kind: 'box', ask: 'Flag it for a weight correction', hint: 'The weight has to include all portions', button: 'Flagged', label: 'Flagged for a correction', fact: 'flagged for a correction' },
            { id: 'correctedWeight', kind: 'weight', wait: 'the weight correction', label: 'Corrected weight', fact: 'corrected to {value} lb' },
            { id: 'portionWeight', kind: 'weight', ask: 'What is the net weight of this portion?', hint: 'Only the portion going to storage now', label: 'Net weight of this portion', fact: '{value} lb to storage' }
        ]
    },
    {
        title: 'DA',
        checks: [
            {
                id: 'da', kind: 'choice', ask: 'Is it the correct DA and SIT approved?', label: 'Correct DA and SIT approved',
                options: { ok: 'Yes, both', wrong: 'Wrong DA', unapproved: 'Not SIT approved' },
                fact: { ok: 'Correct and SIT approved', wrong: 'Wrong DA', unapproved: 'Not SIT approved' }
            },
            {
                id: 'planner', kind: 'choice', ask: 'Ask the planner if it can go into SIT here', hint: 'If confirmed, the planner updates it', wait: 'the planner to confirm this facility', label: 'What the planner said',
                options: { confirmed: 'Confirmed', denied: 'Denied' }, fact: { confirmed: 'confirmed by the planner', denied: 'denied by the planner' },
                other: { text: 'Asked, waiting on it', set: { plannerAsked: true } }
            },
            { id: 'driverTold', kind: 'box', ask: 'Tell the driver to go to the correct DA', button: 'Told the driver', label: 'Told the driver to go to the correct DA', fact: 'driver sent to the correct one' },
            { id: 'driverThere', kind: 'box', wait: 'the driver to get to the correct DA', button: 'The driver is there', label: 'The driver is at the correct DA', fact: 'and is there' },
            {
                id: 'daApproved', kind: 'choice', ask: 'Is this DA SIT approved?', label: 'Is this DA SIT approved?',
                options: { yes: 'Yes', no: 'No' }, fact: { yes: 'SIT approved', no: 'not SIT approved' }
            },
            { id: 'rerouteAsked', kind: 'box', ask: 'Ask the planner to reroute the driver', hint: 'It has to go to a SIT approved facility', button: 'Asked', label: 'Asked the planner to reroute the driver', fact: 'rerouted' },
            { id: 'rerouted', kind: 'box', wait: 'the driver to get to an approved facility', button: 'The driver is there', label: 'The driver is at an approved facility', fact: 'driver is at an approved facility' }
        ]
    },
    {
        title: 'Member',
        checks: [
            { id: 'toldService', kind: 'box', ask: 'Tell customer service the {load} has arrived', hint: 'They reach out to the member', button: 'Told them', label: 'Customer service knows the {load} has arrived', fact: 'Customer service knows the {load} has arrived' }
        ]
    },
    {
        title: 'Reweigh',
        checks: [
            {
                id: 'reweigh', kind: 'choice', ask: 'Is a reweigh needed?', hint: 'If so, the hauler and DA have to know', label: 'Is a reweigh needed?',
                options: { no: 'No', known: 'Yes, they know', needed: 'Yes, not advised yet' }, fact: { no: 'Not needed', known: 'Needed', needed: 'Needed' }
            },
            { id: 'advised', kind: 'box', ask: 'Advise the hauler and DA of the reweigh', button: 'Advised', label: 'The hauler and DA have been advised', fact: 'hauler and DA advised' },
            {
                id: 'heavyWeight', kind: 'weight', ask: 'Ask the driver or DA for the heavy weight', wait: 'the heavy weight', label: 'Heavy weight', fact: 'heavy weight {value} lb',
                other: { text: 'Asked, waiting on it', set: { heavyAsked: true } }
            }
        ]
    },
    {
        title: 'Offload',
        checks: [
            { id: 'offload', kind: 'box', ask: 'Authorize the DA to offload', button: 'Authorized', label: 'The DA is authorized to offload', fact: 'Authorized' }
        ]
    },
    {
        title: 'DPS',
        checks: [
            { id: 'arrivedDps', kind: 'box', ask: 'Arrive in DPS on {arrived}, {load}, {net} lb', button: 'Arrived', label: 'Arrived in DPS as a {load}', fact: 'Arrived as a {load}' },
            { id: 'submitted', kind: 'box', ask: 'Submit for SIT in DPS', button: 'Submitted', label: 'Submitted for SIT', fact: 'submitted for SIT {submitted}' },
            { id: 'submittedOn', kind: 'date', label: 'Submitted on' }
        ]
    },
    {
        title: 'SIT',
        checks: [
            { id: 'pend', kind: 'box', ask: 'Update the task to SIT PEND', button: 'Updated', label: 'The task says SIT PEND', fact: 'Task says SIT PEND' },
            { id: 'approved', kind: 'box', wait: 'SIT approval in DPS', button: 'It is approved', label: 'SIT is approved in DPS', fact: 'approved {approved}' },
            { id: 'approvedOn', kind: 'date', label: 'Approved on' }
        ]
    }
];

/* The line under the name of the shipment. A shipment has to be arrived and submitted for SIT on the day it arrives */
const STATUS = {
    coming: 'Not arrived yet',
    undated: 'Arrived',
    today: 'Arrived today, {arrived}. Clear it for SIT today',
    late: 'Late: it arrived {arrived} and had to be cleared for SIT that day',
    submitted: 'Submitted for SIT {submitted}',
    approved: 'Cleared for SIT {approved}'
};

/* The groups in the list of shipments, in order */
const GROUPS = {
    todo: 'To do',
    waiting: 'Waiting',
    coming: 'Not arrived',
    pend: 'SIT PEND',
    cleared: 'Cleared'
};
