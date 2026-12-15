import { Form } from 'react-bootstrap';

const UsersSearch = ({
  value,
  onSearch,
  placeholder = 'Buscar usuario...',
  ariaLabel = 'Buscar usuario',
}) => {
  return (
    <Form.Group controlId="searchUser">
      <Form.Control
        className="users-search"
        type="text"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) => onSearch(event.target.value)}
      />
    </Form.Group>
  );
};

export default UsersSearch;
