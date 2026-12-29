import { useSearchParams } from 'react-router-dom';
import cases from './cases.json';
import { roles } from './model';

export function useTrialReturn() {
  const [params] = useSearchParams();
  const role = roles.find((id) => id === params.get('trial'));
  return {
    role,
    path: role ? '/app/pathways/' + cases[role].slug : undefined,
    search: role ? '?trial=' + role : '',
  };
}
