// Défi du jour : 5 questions tirées de tout le contenu débloqué, le même tirage toute la journée.
import { seededRng, shuffle } from './random';

export const CHALLENGE_SIZE = 5;

export function pickChallenge(poolIds: string[], day: string): string[] {
  const sorted = [...new Set(poolIds)].sort(); // indépendant de l'ordre de chargement
  return shuffle(sorted, seededRng(`defi-${day}`)).slice(0, CHALLENGE_SIZE);
}
