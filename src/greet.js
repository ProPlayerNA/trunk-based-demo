import { isEnabled } from './flags.js';

export function greet(name, env = process.env) {
  if (name && isEnabled('personalized_greeting', env)) return `Hello, ${name}!`;
  return 'Hello, world!';
}
