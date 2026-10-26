export function initialQuest() { return { started: false, rescued: [], completed: false }; }
export function startQuest(state) { return { ...state, started: true }; }
export function rescueChicken(state, id) {
  if (!state.started || !['clover','pip','pearl'].includes(id) || state.rescued.includes(id)) return state;
  const rescued = [...state.rescued, id];
  return { ...state, rescued, completed: rescued.length === 3 };
}
export function farmerReply(state, topic) {
  if (state.completed) return { emotion: 'happy', text: "Clover, Pip, Pearl… all home! You've put this old farmer's heart at ease. Thank you, friend." };
  if (topic === 'where') return { emotion: 'worried', text: "Clover likes the cornfield, Pip hides near the well, and Pearl wanders toward the trees. Walk up to each one and bring them home." };
  if (topic === 'help') return { emotion: 'hopeful', text: "You would do that for me? Bring my three hens back to their coop. I'll be right here, keeping the others safe." };
  if (state.rescued.length) return { emotion: 'hopeful', text: `You've brought ${state.rescued.length} home! Just ${3-state.rescued.length} more to find. I knew I could count on you.` };
  return { emotion: 'worried', text: "Oh, hello there… I'm trying to keep it together. Three of my hens slipped out this morning, and I can't leave the farm to find them." };
}
