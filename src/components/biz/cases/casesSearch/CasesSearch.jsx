import { Form } from 'react-bootstrap';

const CasesSearch = ({ value, onSearch }) => {
  return (
    <Form.Control
      className="cases-search"
      type="text"
      value={value}
      placeholder="Buscar por carátula, CUIJ, cliente, contraparte o juzgado..."
      aria-label="Buscar expediente"
      onChange={(event) => onSearch(event.target.value)}
    />
  );
};

export default CasesSearch;
