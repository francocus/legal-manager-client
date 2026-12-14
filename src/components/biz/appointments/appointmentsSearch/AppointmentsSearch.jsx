import { Form } from 'react-bootstrap';

const AppointmentsSearch = ({ value, onSearch }) => {
  return (
    <Form.Control
      className="appointments-search"
      type="text"
      value={value}
      placeholder="Buscar por cliente, abogado, motivo o N° de causa..."
      aria-label="Buscar turno"
      onChange={(event) => onSearch(event.target.value)}
    />
  );
};

export default AppointmentsSearch;
