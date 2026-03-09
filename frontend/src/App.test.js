import { render, screen } from '@testing-library/react';
import FeedbackMessage from './components/FeedbackMessage';

test('renders feedback message text', () => {
  render(<FeedbackMessage type="success" message="Operation complete" />);
  expect(screen.getByText(/Operation complete/i)).toBeInTheDocument();
});
