// Who is staying. How they look and what they do is here; what they say is in js/text.
// A guest's trouble (`odd`) travels with them; the rest of the room depends on where they are met.

const S = ['#f3bd94', '#e2a276', '#c98258', '#9a5c3c', '#7a4632']

export const GUESTS = {
  ofelia: { act: 'knit', look: { hair: 'bun', hairColor: '#e8dcd0', wear: 'sweater', top: '#a03a34', skin: S[1], glasses: '#d0a24a' }, set: { scheme: 'ochre', side: 1, large: 'fireplace' } },
  anselmo: { act: 'telescope', odd: 'flood', look: { hat: 'cap', hatColor: '#1f2f4a', beard: 'full', hairColor: '#e8e4dc', wear: 'coat', top: '#1f3f5a', skin: S[2] } },
  perpetua: { act: 'mend', odd: 'clocks', look: { hair: 'side', hairColor: '#8a8a94', glasses: '#d0a24a', wear: 'vest', top: '#4a3050', skin: S[4] } },
  raposo: { act: 'umbrella', odd: 'rain', look: { head: 'fox', wear: 'suit', top: '#3a4a5a', bottom: '#2a3440', paw: '#2a1416', tail: '#d9682e', prop: '#c8323a' } },
  garza: { act: 'stand', odd: 'flood', look: { head: 'heron', wear: 'robe', top: '#241a24', trim: '#fff4dc', skin: '#9db4c0', isBarefoot: true } },
  luz: { act: 'read', look: { head: 'lamp', wear: 'dress', top: '#3a6a70', skin: S[1] }, set: { light: 'pendant' } },
  baltazar: { act: 'write', look: { head: 'bowl', wear: 'suit', top: '#7a2c3a', skin: '#e2a276' } },
  amparo: { act: 'tea', odd: 'candles', look: { head: 'moth', wear: 'gown', top: '#8a7a5a', wings: '#b89a6a', paw: '#8a6a4a', skin: '#cbb08a' } },
  iole: { act: 'water', odd: 'deep', look: { head: 'diver', wear: 'overalls', top: '#b8a078', bottom: '#8a7450', shoes: '#4a4048' }, set: { scheme: 'teal', floor: 'tiles' } },
  tomas: { act: 'violin', odd: 'whale', look: { hair: 'curls', hairColor: '#2a1a18', wear: 'vest', top: '#5a2a3a', skin: S[3] } },
  nadia: { act: 'iron', odd: 'gravity', look: { head: 'astronaut', wear: 'uniform', top: '#fff0dc', bottom: '#d8d0c8', trim: '#e8583a', skin: '#fff0dc', shoes: '#8a8a94' } },
  refugio: { act: 'trumpet', odd: 'candles', look: { head: 'skull', wear: 'suit', top: '#1c1420', tie: '#e8583a', paw: '#fff4dc', skin: '#fff4dc' } },
  nimbo: { act: 'stand', odd: 'rain', look: { head: 'cloud', wear: 'coat', top: '#5a6a80', skin: '#dbe4ea' } },
  horacio: { act: 'pack', look: { head: 'clock', wear: 'suit', top: '#2f5f6f', tie: '#e8b04a', skin: S[2] } },
  balam: { act: 'read', odd: 'vines', look: { head: 'jaguar', wear: 'robe', top: '#6f3a64', paw: '#e0a040', tail: '#e0a040', isBarefoot: true, skin: '#e0a040' }, set: { scheme: 'mint', side: -1, large: 'shelves' } },
  espino: { act: 'wave', odd: 'dune', look: { head: 'cactus', wear: 'shirt', top: '#c9682e', paw: '#4f8a52', skin: '#4f8a52' } },
  ulula: { act: 'write', odd: 'books', look: { head: 'owl', wear: 'vest', top: '#3f5a3a', paw: '#8a6248', skin: '#8a6248' } },
  octavia: { act: 'type', odd: 'tentacles', look: { head: 'octopus', wear: 'shirt', top: '#fff0dc', bottom: '#2a2a48', paw: '#d25a6a', skin: '#d25a6a' } },
  salvia: { act: 'look', odd: 'forest', look: { head: 'deer', wear: 'coat', top: '#8a3a30', paw: '#5a3420', skin: '#a86a42' } },
  canuto: { act: 'accordion', look: { head: 'cage', wear: 'stripes', top: '#fff0dc', trim: '#3a5a80', skin: S[1] } },
  estela: { act: 'radio', look: { head: 'screen', wear: 'dress', top: '#e8a04a', skin: S[2] }, set: { scheme: 'teal' } },
  selene: { act: 'paint', odd: 'stars', look: { head: 'moon', wear: 'robe', top: '#34467f', paw: '#ffe9b0', skin: '#ffe9b0' } },
  maceta: { act: 'water', look: { head: 'pot', wear: 'overalls', top: '#e8d8b0', bottom: '#5a7a4a', skin: S[3] }, set: { corner: 'plant' } },
  marisol: { act: 'sew', odd: 'small', look: { hair: 'braids', hairColor: '#2a1a18', wear: 'dress', top: '#d25a6a', skin: S[2] }, set: { light: 'none', floor: 'planks' } },
  enrique: { act: 'suitcase', odd: 'vast', look: { hat: 'bowler', hatColor: '#2a2030', wear: 'suit', top: '#a03a34', skin: S[0], beard: 'moustache' } },
  renata: { act: 'handstand', odd: 'upside', look: { hair: 'tail', hairColor: '#8a3a20', wear: 'stripes', top: '#fff0dc', trim: '#a03a34', skin: S[1] } },
  olmedo: { act: 'wave', odd: 'train', look: { hat: 'cap', hatColor: '#7a2c3a', wear: 'uniform', top: '#7a2c3a', trim: '#e8b04a', beard: 'moustache', hairColor: '#8a8a94', skin: S[3] }, set: { scheme: 'mint' } },
  consuelo: { act: 'sweep', odd: 'parade', look: { hat: 'scarf', hatColor: '#3a6a70', wear: 'apron', top: '#c8643c', skin: S[2] } },
  leandro: { act: 'look', odd: 'city', look: { hair: 'bald', hairColor: '#4a3a34', wear: 'suit', top: '#3a3f6a', tie: '#e8583a', skin: S[2], beard: 'moustache' } },
  graciela: { act: 'read', odd: 'letters', look: { hair: 'long', hairColor: '#4a2a20', wear: 'dress', top: '#3a6a90', skin: S[0], glasses: '#fff4dc' } },
  nieves: { act: 'cook', odd: 'cats', look: { hair: 'bun', hairColor: '#e8e4dc', wear: 'apron', top: '#6f3a64', skin: S[1], glasses: '#d0a24a' } },
  ramiro: { act: 'juggle', odd: 'orange', look: { hat: 'straw', hatColor: '#e8c878', wear: 'overalls', top: '#fff0dc', bottom: '#3a5a80', skin: S[3] } },
  ines: { act: 'tea', odd: 'doorway', look: { hair: 'curls', hairColor: '#6a2f1c', wear: 'dress', top: '#fff0dc', trim: '#3a7a98', skin: S[2], isBarefoot: true, hat: 'straw', hatColor: '#f0d8a0' } },
  ignatius: { act: 'candle', odd: 'snow', look: { hat: 'night', hatColor: '#3a5a80', wear: 'coat', top: '#7a3a30', scarf: '#e8b04a', beard: 'long', hairColor: '#e8e4dc', skin: S[0] } },
  estrella: { act: 'ladder', odd: 'stars', look: { hat: 'miner', hatColor: '#e8b04a', wear: 'overalls', top: '#a03a34', bottom: '#34467f', skin: S[4], hair: 'tail' } },
  julio: { act: 'tea', odd: 'moon', look: { hair: 'quiff', hairColor: '#1c1420', wear: 'sweater', top: '#34467f', skin: S[2] } },
  violeta: { act: 'dance', odd: 'echo', look: { hair: 'bob', hairColor: '#1c1420', wear: 'dress', top: '#8a4a9a', trim: '#ffd98a', skin: S[1], earring: '#ffd98a' } },
  fausto: { act: 'float', odd: 'balloons', look: { hair: 'side', hairColor: '#6a3420', wear: 'pajamas', top: '#e8a04a', bottom: '#e8a04a', skin: S[2], beard: 'full' } },
  matilde: { act: 'read', odd: 'books', look: { hair: 'bob', hairColor: '#b0b0b8', wear: 'coat', top: '#2f5f44', skin: S[4], glasses: '#ffd98a' } },
  socorro: { act: 'iron', odd: 'laundry', look: { hat: 'scarf', hatColor: '#e8b04a', wear: 'apron', top: '#3a7a98', skin: S[4] } },
  silvano: { act: 'camera', odd: 'butterflies', look: { hat: 'straw', hatColor: '#e0c890', wear: 'shorts', top: '#c8a878', bottom: '#a08858', skin: S[0], beard: 'full', hairColor: '#8a5030' } },
  paloma: { act: 'bird', odd: 'birds', look: { hair: 'long', hairColor: '#1c1420', wear: 'gown', top: '#5f9a96', trim: '#fff4dc', skin: S[3] } },
  nicolas: { act: 'guitar', odd: 'fireflies', look: { hat: 'sailor', trim: '#1f3f5a', wear: 'sweater', top: '#1f3f5a', beard: 'full', hairColor: '#c8c4bc', skin: S[1] } },
  osvaldo: { act: 'float', look: { hat: 'top', hatColor: '#1c1420', trim: '#c8323a', wear: 'suit', top: '#1c1420', tie: '#c8323a', beard: 'moustache', skin: S[1] } },
  valentin: { act: 'mirror', odd: 'mirrorball', look: { hair: 'quiff', hairColor: '#1c1420', wear: 'suit', top: '#6f3a64', tie: '#ffd98a', skin: S[2] } },
  remedios: { act: 'map', odd: 'sway', look: { hat: 'sailor', trim: '#a03a34', hair: 'braids', hairColor: '#6a2f1c', wear: 'coat', top: '#a03a34', skin: S[3], patch: true } },
  aurelio: { act: 'dance', look: { hat: 'bowler', hatColor: '#3a2a34', wear: 'vest', top: '#3a2a34', bottom: '#3a2a34', skin: S[2], beard: 'moustache', hairColor: '#8a8a94' }, set: { large: 'gramophone' } },
  clara: { act: 'cello', look: { hair: 'long', hairColor: '#6a2418', wear: 'gown', top: '#1f3f4a', trim: '#e8b04a', skin: S[0] }, set: { scheme: 'ember' } },
  aristides: { act: 'chess', look: { hair: 'bald', hairColor: '#e8e4dc', wear: 'sweater', top: '#5a5a40', skin: S[3], glasses: '#fff4dc', beard: 'full' } },
  baptista: { act: 'fish', look: { hat: 'straw', hatColor: '#d8b070', wear: 'overalls', top: '#a03a34', bottom: '#3a4a5a', beard: 'long', hairColor: '#e8e4dc', skin: S[3] }, set: { scheme: 'coral', side: 1, large: 'aquarium', floor: 'planks', rug: 'none' } },
  rosario: { act: 'type', look: { hair: 'short', hairColor: '#c8683a', wear: 'shirt', top: '#2f5f6f', skin: S[0], glasses: 'dark', earring: '#e8b04a' } },
  emilio: { act: 'paint', look: { hat: 'beret', hatColor: '#1c2a48', wear: 'stripes', top: '#fff0dc', trim: '#1c2a48', skin: S[2], beard: 'moustache' } },
  dionisio: { act: 'cook', odd: 'smoke', look: { hat: 'chef', wear: 'apron', top: '#fff0dc', skin: S[3], beard: 'moustache', hairColor: '#1c1420' } },
  ludmila: { act: 'bath', look: { hat: 'crown', hatColor: '#ffd24a', hair: 'bun', hairColor: '#e8dcd0', skin: S[0], beads: '#e8583a' } },
  teodoro: { act: 'piano', look: { hairColor: '#2a1a18', top: '#c8643c', skin: S[4] }, set: { scheme: 'rose' } },
  benedita: { act: 'yoga', look: { hat: 'scarf', hatColor: '#fff4dc', wear: 'gown', top: '#4a4a6a', skin: S[4] }, set: { scheme: 'coral' } },
  dolores: { act: 'map', look: { hair: 'tail', hairColor: '#8a8a94', wear: 'coat', top: '#7a7a4a', scarf: '#c8323a', skin: S[1] } },
  gaspar: { act: 'puppet', look: { hat: 'beret', hatColor: '#6f3a64', wear: 'vest', top: '#6f3a64', skin: S[1], hairColor: '#e8e4dc', beard: 'full' } },
  homero: { act: 'pigeons', look: { hat: 'cap', hatColor: '#5a5a48', wear: 'coat', top: '#5a5a48', skin: S[2], beard: 'full', hairColor: '#b0b0b8' } },
  pia: { act: 'kite', look: { hair: 'braids', hairColor: '#1c1420', wear: 'shorts', top: '#ffc861', bottom: '#3a5a80', skin: S[2] } },
  celeste: { act: 'telescope', look: { hair: 'curls', hairColor: '#3a2a34', wear: 'coat', top: '#34467f', trim: '#ffd98a', skin: S[4], glasses: '#ffd98a' } },
  previous: { act: 'candle', look: { hair: 'side', hairColor: '#c8d4dc', wear: 'suit', top: '#a8b8c4', bottom: '#8a9aa8', trim: '#e8f0f4', tie: '#7a8a98', skin: '#dfe8ec', shoes: '#6a7a88', beard: 'moustache' }, set: { light: 'chandelier' } },
  pio: { act: 'suitcase', look: { hat: 'porter', hatColor: '#c8323a', trim: '#ffd24a', wear: 'uniform', top: '#c8323a', bottom: '#2a2030', skin: S[3] }, set: { corner: 'cases' } },
  otono: { act: 'sweep', odd: 'leaves', look: { hair: 'curls', hairColor: '#c8683a', wear: 'sweater', top: '#8a4a26', scarf: '#5a7a4a', skin: S[1] } },
  abigail: { act: 'tea', odd: 'tentacles', look: { hair: 'bun', hairColor: '#b0b0b8', wear: 'dress', top: '#b06a80', beads: '#fff4dc', skin: S[0], hat: 'flowers' } },
  nueve: { act: 'radio', look: { hair: 'short', hairColor: '#1c1420', wear: 'shirt', top: '#5a5a48', skin: S[2], glasses: 'dark' }, set: { light: 'bulb', scheme: 'slate' } },
  cinta: { act: 'sew', odd: 'ribbon', look: { hair: 'bun', hairColor: '#1c1420', wear: 'dress', top: '#2f5f6f', trim: '#ffb898', skin: S[3], glasses: '#ffd98a' } },
  florencia: { act: 'water', odd: 'vines', look: { hat: 'flowers', hair: 'long', hairColor: '#4a2a1c', wear: 'dress', top: '#5a8a5a', skin: S[2] } },
  lazaro: { act: 'doze', look: { hat: 'night', hatColor: '#a03a34', wear: 'pajamas', top: '#6a8ab0', bottom: '#6a8ab0', beard: 'full', hairColor: '#8a8a94', skin: S[1] } },
}

/** The one the call is for. Nobody has told them that it is still dusk. */
export const SLEEPER = {
  id: 'sleeper', act: 'bed', odd: 'laptop',
  look: { hair: 'short', hairColor: '#2a1a18', wear: 'pajamas', top: '#6a8ab0', bottom: '#6a8ab0', skin: '#c98258', hat: 'night', hatColor: '#3a5a80' },
  set: { scheme: 'indigo', side: 1, middle: 'sideboard', corner: 'floorLamp', rug: 'round', floor: 'planks', paper: 'peaks', frame: 'wood', wall: 'calendar', sill: 'cat', light: 'none', shift: 0, hasDado: true },
}

/** Who is in the rooms that the telephone rings in, on the way down. */
export const ROUTE = [304, 207, 403, 205]
export const ROUTE_GUESTS = ['ofelia', 'baptista', 'balam']

export const guestIds = Object.keys(GUESTS)
