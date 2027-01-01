# SIT Clearing

A card for each shipment that is being cleared for SIT. The card asks for one thing at a time, and grows as you answer. It is plain HTML, CSS and JavaScript: no login, no framework, nothing to install.

**Use it here:** [https://frugalintel.github.io/sit-clearing/](https://frugalintel.github.io/sit-clearing/)

## How to use it

1. In the morning, add every precleared shipment: type the GBL or name and press Enter, or paste a whole list with one shipment per line.
2. When a shipment arrives, press Arrived beside it. Its card opens, with today as the arrival date.
3. Answer what the yellow box asks. The answer moves into the card below, and the next question takes its place.
4. At the end of the day, press Export to Excel and send the file off.

Precleared means that within 24 hours of arrival customer service reached the member, the member confirmed SIT is needed, and it is in DPS Remarks. Only add a shipment once that is done.

- While someone else has to act, they stand in a gray row under the question, and the card moves on to whatever else can be done.
- Later puts a question off and asks the next one. Undo takes the last answer back.
- To change something, press it in the card.
- When there is nothing left to do but wait, the card offers the next shipment that needs something.

| Keys | What they do |
| --- | --- |
| 1, 2, 3 | Choose that answer |
| Enter | Press the main button, or save a weight |
| Ctrl+Z | Undo the last answer |

The list shows where every shipment stands:

| Group | What it means |
| --- | --- |
| To do | There is something you can do now. It is under the name |
| Waiting | Someone else has to act: docs, the hauler, the planner or the driver |
| Not arrived | The card is set up and the shipment is on its way |
| SIT PEND | Submitted, and waiting on approval in DPS |
| Cleared | SIT is approved. Remove all takes these off the list |

## The day it arrives

A shipment has to be arrived in DPS and submitted for SIT on the day it arrives. The card says so under the name, and the DPS step gives the date to arrive it on.

- From the next day on, a shipment that is not submitted yet is marked Late and comes first in its group.
- If it arrived on another day, press Arrival in the card and change the date. If it was already arrived in DPS, the card asks for that again, because DPS has the old date.

## Export to Excel

The button makes an Excel file of every cleared shipment: its arrival date, whole or split, the weights, and the dates it was submitted and approved. You can also add the ones that are SIT PEND. Before you download, it names every shipment that has arrived but is not submitted yet.

After you have checked the file, you can take the cleared ones off the list, so that they are not in tomorrow's file too.

## Colors

The round button beside Export to Excel opens the colors: light or dark, nine color sets, and your own. Auto goes along with the computer, so it turns dark when the computer does.

Your own set is two colors, a highlighter for the box that says what to do now, and a background. Everything else follows from those two, and the words turn lighter or darker until they are easy to read. Dark keeps only a touch of the background. What you choose is kept in your browser, for you only.

## What it asks, and when

| Step | What has to happen first |
| --- | --- |
| The weight entered, and whole or split | The shipment has arrived |
| For a split: the weight includes all portions, and the net weight of the portion going to storage | The weight is entered |
| The DA is correct and SIT approved | The shipment has arrived |
| Tell customer service the whole or split has arrived | Whole or split is known |
| Reweigh: hauler and DA advised, heavy weight in | The shipment has arrived |
| Authorize the DA to offload | The DA is correct and SIT approved, and the heavy weight is in or no reweigh is needed |
| Arrive in DPS on the arrival date, as a whole or split | The arrival date is known, the weight is done, and the DA is correct and SIT approved. This can be before the offload |
| Submit for SIT in DPS | Arrived in DPS |
| Update the task to SIT PEND | Submitted for SIT |
| SIT approved in DPS | The task says SIT PEND |

When something is not right, the card says who to go to:

| If | Then |
| --- | --- |
| The weight is not entered | Ask the docs team. If they have it, they get 30 minutes to enter it, and the card asks again when that is up. If they don't have it, ask the hauler for it and enter it yourself |
| A split's weight does not include all portions | Flag the shipment for a weight correction |
| It is the wrong DA | Ask the planner if it can go into SIT at this facility. If the planner confirms and updates it, go on. If not, tell the driver to go to the correct DA |
| The DA is not SIT approved | Ask the planner to reroute the driver to an approved facility |

- SIT approval belongs to one facility. If the shipment goes to another DA, it has to be checked again.
- A missing weight or a weight correction holds back only the arrival in DPS.
- If whole changes to split or the other way around, customer service and the arrival in DPS have to be done again, because they were told the other one.
- When the rest of a split arrives, add it as its own shipment, such as `KKFA0012345 portion 2`.

## Where the cards are kept

In your browser, on your computer. Nothing is sent anywhere, and the Excel file is made on your computer too. That also means a coworker or another computer does not see your cards, and clearing the browser's data removes them.

## Changing things

| To change | Edit |
| --- | --- |
| The questions, the answers, what the card says about them, and the names of the groups | `data/steps.js` |
| The columns of the Excel file, their order, and the name of the file | `data/export.js` |
| What has to happen before what | `js/rules.js`. `DOCS_MINUTES` is the time the docs team gets |
| The color sets | `data/looks.js`. Each one is a name and two colors |
| How the other colors follow from those two, in light and dark | `js/look.js` |
| Sizes | the block at the top of `css/styles.css` |
| The Colors panel | `js/colors.js` |
| The page itself: the list, saving, the open card | `js/app.js` |
| How the Excel file is made | `js/excel.js` |

After changing a file, raise its `?v=` number in `index.html` so browsers load the new copy.

To try changes on your own computer, download the project and double-click `index.html`.

## License

The font is Atkinson Hyperlegible Next, made by the Braille Institute so that characters such as 0 and O can't be mixed up. It is under the SIL Open Font License, which is next to it in `fonts`.
