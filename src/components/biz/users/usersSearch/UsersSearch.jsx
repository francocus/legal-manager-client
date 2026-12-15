import { Form } from 'react-bootstrap';

const UsersSearch = ({
  value,
  onSearch,
  placeholder = 'Buscar usuario...',
  ariaLabel = 'Buscar usuario',
}) => {
  return (
    <Form.Control
      className="cases-search"
      type="text"
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(event) => onSearch(event.target.value)}
    />
  );
};

export default UsersSearch;
