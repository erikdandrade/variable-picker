import './styles/main.scss';
import { createMessageInput } from './components/message-input';

document.addEventListener('DOMContentLoaded', () => {
  const mount = document.getElementById('message-input-mount');
  if (mount) createMessageInput(mount);
});
