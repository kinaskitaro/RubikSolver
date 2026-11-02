import { render, screen } from '@testing-library/react';
import Cube3D from '../components/cube/Cube3D';

it('renders 3d cube placeholder', () => {
  render(<Cube3D />);
  const el = screen.getByTestId('cube-3d');
  expect(el).toBeInTheDocument();
});