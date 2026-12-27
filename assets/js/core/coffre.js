// Coffre : copies des fichiers gardées dans le navigateur.
import { spoofed } from './files.js';
export const MAX_FILE = 200 * 1024 * 1024;
export function refusal(file) {
  if (spoofed(file.name)) return 'Nom de fichier suspect (caractères invisibles).';
  if (!/\.(package|ts4script|zip)$/i.test(file.name)) return 'Le coffre accepte les .package, .ts4script et .zip.';
  if (file.size > MAX_FILE) return 'Fichier trop lourd : 200 Mo maximum.';
  return '';
}
