/* STEPS
   The words on a clearing sheet, in the order the work is done. Edit the wording between the quotes,
   then raise the number after data/steps.js?v= in index.html.

   Each step has one or more checkpoints:
     label    what stands beside the box, the choice or the field
     next     what the sheet tells you to do while it is open
     wait     what follows "Waiting on" while someone else has to act
     late     what it says instead once the wait has taken too long
     options  the answers of a choice
   {load} becomes "whole" or "split".

   Keep each id as it is: it ties the words to their rule in js/rules.js and to the sheets already saved. */
const STEPS = [
    {
        title: 'Arrival',
        checks: [
            { id: 'arrived', kind: 'box', label: 'The shipment has arrived', wait: 'the shipment to arrive' }
        ]
    },
    {
        title: 'Weight',
        checks: [
            {
                id: 'weightIn', kind: 'choice', label: 'Has the weight been entered?',
                options: { yes: 'Yes', no: 'No' },
                next: 'Check if the weight has been entered'
            },
            {
                id: 'docs', kind: 'choice', label: 'Can the docs team enter it within 30 minutes?',
                options: { yes: 'Yes', no: 'No, they do not have it' },
                next: 'Ask the docs team if they have the weight and can enter it within 30 minutes'
            },
            { id: 'haulerAsked', kind: 'box', label: 'Asked the hauler for the weight', next: 'Ask the hauler for the weight' },
            { id: 'haulerSent', kind: 'box', label: 'The hauler sent the weight', wait: 'the weight from the hauler' },
            {
                id: 'entered', kind: 'box', label: 'The weight is entered now',
                next: 'Enter the weight from the hauler yourself',
                wait: 'the docs team to enter the weight',
                late: 'Docs has had 30 minutes. If the weight is not in, change their answer to No and ask the hauler'
            },
            {
                id: 'load', kind: 'choice', label: 'How is it arriving?',
                options: { whole: 'Whole', split: 'Split, the rest comes later' },
                next: 'Find out if it is arriving whole or split'
            },
            { id: 'wholeWeight', kind: 'weight', label: 'Weight of the whole', next: 'Fill in the weight of the whole' },
            {
                id: 'allPortions', kind: 'choice', label: 'Does the weight entered include all portions?',
                options: { yes: 'Yes', no: 'No' },
                next: 'Check that the weight entered includes all portions'
            },
            { id: 'flagged', kind: 'box', label: 'Flagged for a weight correction', next: 'Flag the shipment for a weight correction' },
            { id: 'corrected', kind: 'box', label: 'The weight has been corrected', wait: 'the weight correction' },
            { id: 'portionWeight', kind: 'weight', label: 'Net weight of the portion going to storage', next: 'Get the net weight of the portion going to storage' }
        ]
    },
    {
        title: 'Destination agent',
        checks: [
            {
                id: 'daCorrect', kind: 'choice', label: 'Is the DA receiving it the correct one?',
                options: { yes: 'Yes', no: 'No' },
                next: 'Check that the DA receiving it is the correct one'
            },
            { id: 'plannerAsked', kind: 'box', label: 'Asked the planner if it can go into SIT at this facility', next: 'Ask the planner if it can go into SIT at this facility' },
            {
                id: 'planner', kind: 'choice', label: 'What did the planner say?',
                options: { confirmed: 'Confirmed and updated', denied: 'Denied' },
                wait: 'the planner to confirm or deny this facility'
            },
            { id: 'driverTold', kind: 'box', label: 'The driver knows to go to the correct DA', next: 'Tell the driver to go to the correct DA' },
            { id: 'driverThere', kind: 'box', label: 'The driver is at the correct DA', wait: 'the driver to get to the correct DA' },
            {
                id: 'daApproved', kind: 'choice', label: 'Is this DA SIT approved?',
                options: { yes: 'Yes', no: 'No' },
                next: 'Check that the DA is SIT approved'
            },
            { id: 'rerouteAsked', kind: 'box', label: 'Asked the planner to reroute the driver to a SIT approved facility', next: 'Ask the planner to reroute the driver to a SIT approved facility' },
            { id: 'rerouted', kind: 'box', label: 'The driver is at the SIT approved facility', wait: 'the driver to get to a SIT approved facility' }
        ]
    },
    {
        title: 'Customer service',
        checks: [
            {
                id: 'toldService', kind: 'box',
                label: 'Customer service knows the {load} has arrived and will let the member know',
                next: 'Tell customer service the {load} has arrived, so they can let the member know'
            }
        ]
    },
    {
        title: 'Reweigh',
        checks: [
            {
                id: 'reweigh', kind: 'choice', label: 'Is a reweigh needed?',
                options: { yes: 'Yes', no: 'No' },
                next: 'Find out if a reweigh is needed'
            },
            { id: 'advised', kind: 'box', label: 'The hauler and DA have been advised', next: 'Make sure the hauler and DA have been advised that a reweigh is needed' },
            { id: 'asked', kind: 'box', label: 'Asked the driver or DA for the heavy weight', next: 'Ask the driver or DA for the heavy weight' },
            { id: 'heavyWeight', kind: 'weight', label: 'Heavy weight', wait: 'the heavy weight from the driver or DA' }
        ]
    },
    {
        title: 'Offload',
        checks: [
            { id: 'offload', kind: 'box', label: 'The DA is authorized to offload', next: 'Authorize the DA to offload' }
        ]
    },
    {
        title: 'DPS',
        checks: [
            { id: 'arrivedDps', kind: 'box', label: 'Arrived in DPS as a {load}', next: 'Arrive it in DPS as a {load}' },
            { id: 'submitted', kind: 'box', label: 'Submitted for SIT in DPS', next: 'Submit for SIT in DPS' }
        ]
    },
    {
        title: 'SIT PEND',
        checks: [
            { id: 'pend', kind: 'box', label: 'Task updated to SIT PEND', next: 'Update the task to SIT PEND' },
            { id: 'approved', kind: 'box', label: 'SIT is approved in DPS', wait: 'SIT approval in DPS' }
        ]
    }
];

/* The groups in the list of shipments, in order */
const GROUPS = {
    todo: 'To do',
    waiting: 'Waiting',
    coming: 'Not arrived',
    pend: 'SIT PEND',
    cleared: 'Cleared'
};
