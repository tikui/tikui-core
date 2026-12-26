import { ComponentDoc } from '@tikui/core/tsx';

const Button = ({ variant }: { variant: 'primary' }) => <button class={variant} />;

export default () => (
  <div>
    <Button variant="unknown" />
    <button clas="button" />
    <ComponentDoc />
  </div>
);
