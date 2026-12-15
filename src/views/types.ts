import type { ScpmsContext } from '../data';
import type { User } from '../models';

export interface FeedbackMessage {
  type: 'success' | 'error';
  text: string;
}

export interface DashboardViewProps {
  context: ScpmsContext;
  currentUser: User;
  onNotify: (msg: FeedbackMessage) => void;
  onRefresh: () => void;
}
