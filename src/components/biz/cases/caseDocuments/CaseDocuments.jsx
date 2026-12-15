import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Form, Modal, Spinner } from 'react-bootstrap';
import { documentsApi } from '../../../services/api/documentsApi';
import {
  DOCUMENT_TYPE_OPTIONS,
  formatFileSize,
  getDocumentState,
  getTypeLabel,
} from '../../../biz/documents/Documents.data';
import ConfirmDialog from '../../../shared/confirmDialog/ConfirmDialog';
import EmptyState from '../../../shared/emptyState/EmptyState';
import { SkeletonRows } from '../../../shared/skeleton/Skeleton';
import { useToast } from '../../../shared/toast/toast.context';
import { usePreferences } from '../../../services/preferences/preferences.context';
import { formatDate } from '../../../services/utils/format';
import { isAdmin, isLawyer } from '../../../services/consts/roles';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const CaseDocuments = ({ legalCase, currentUser }) => {
  const { showToast } = useToast();
  const { preferences } = usePreferences();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [typeValue, setTypeValue] = useState('');
  const [file, setFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [draft, setDraft] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState(null);
  const fileInputRef = useRef(null);

  const canWrite = isAdmin(currentUser?.role) || isLawyer(currentUser?.role);
  const isClosed = String(legalCase?.status ?? '').toLowerCase() === 'cerrado';

  const caseId = legalCase?.id;

  const loadDocuments = useCallback(async () => {
    if (!caseId) return;
    setLoading(true);
    try {
      setDocuments(await documentsApi.getAll(caseId));
    } catch (error) {
      showToast({ variant: 'danger', message: error.message });
    } finally {
      setLoading(false);
    }
  }, [caseId, showToast]);

  useEffect(() => {
    let active = true;

    (async () => {
      // Yield to a callback frame so loadDocuments' setLoading is async.
      await Promise.resolve();
      if (!active) return;
      await loadDocuments();
    })();

    return () => {
      active = false;
    };
  }, [loadDocuments]);

  // Draft PDFs travel as base64; build a blob URL for the inline preview and
  // let the cleanup below hand it back to the browser on replace/unmount.
  const draftObjectUrl = useMemo(() => {
    if (!draft?.pdfBase64) return null;
    const binary = atob(draft.pdfBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  }, [draft]);

  useEffect(() => {
    return () => {
      if (draftObjectUrl) URL.revokeObjectURL(draftObjectUrl);
    };
  }, [draftObjectUrl]);

  const stageFile = (selected) => {
    if (!selected) return;

    const lowerName = String(selected.name ?? '').toLowerCase();
    const mime = String(selected.type ?? '').toLowerCase();
    const isAllowed =
      mime === 'application/pdf' ||
      mime === 'image/jpeg' ||
      mime === 'image/jpg' ||
      mime === 'image/png' ||
      lowerName.endsWith('.pdf') ||
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.png');

    if (!isAllowed) {
      showToast({
        variant: 'warning',
        message: 'Solo se aceptan archivos PDF o imágenes JPG/PNG.',
      });
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      showToast({
        variant: 'warning',
        message: 'El archivo supera el tamaño máximo permitido (10 MB).',
      });
      return;
    }

    setFile(selected);
  };

  const handleFileInputChange = (event) => {
    stageFile(event.target.files?.[0] ?? null);
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleDropzoneKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    stageFile(event.dataTransfer.files?.[0]);
  };

  const handleUnstageFile = () => {
    setFile(null);
    // Remounting the input clears the browser-held selection as well.
    setFileInputKey((key) => key + 1);
  };

  const resetForm = () => {
    setTypeValue('');
    handleUnstageFile();
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!typeValue || !file) {
      showToast({ variant: 'warning', message: 'Este campo es obligatorio.' });
      return;
    }

    setUploading(true);
    try {
      await documentsApi.upload(legalCase.id, typeValue, file);
      showToast({ variant: 'success', message: 'Documento cargado correctamente.' });
      resetForm();
      await loadDocuments();
    } catch (error) {
      showToast({ variant: 'danger', message: error.message });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc) => {
    setDownloadingId(doc.id);
    try {
      const { blob, fileName } = await documentsApi.download(doc.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName ?? doc.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      showToast({ variant: 'danger', message: error.message });
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePreview = async (doc) => {
    try {
      setLoadingPreviewId(doc.id);
      const { blob } = await documentsApi.download(doc.id);
      const url = URL.createObjectURL(blob);
      const isImage =
        String(doc.contentType ?? '').startsWith('image/') ||
        /\.(jpg|jpeg|png)$/i.test(doc.fileName || '');
      setPreviewDoc({ doc, url, isImage });
    } catch (error) {
      showToast({ variant: 'danger', message: error.message || 'No se pudo abrir la vista previa.' });
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  // One draft at a time: generating again simply replaces the previous one.
  const handleGenerate = async (kind) => {
    setGenerating(true);
    try {
      const raw =
        kind === 'summary'
          ? await documentsApi.generateAiSummary(caseId)
          : await documentsApi.generateConstancia(caseId);
      setDraft({ ...raw, generatedByAi: kind === 'summary' });
    } catch (error) {
      showToast({ variant: 'danger', message: error.message });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await documentsApi.saveGenerated({
        caseId,
        pdfBase64: draft.pdfBase64,
        summaryText: draft.summaryText,
        generatedByAi: draft.generatedByAi,
      });
      showToast({
        variant: 'success',
        message: draft.generatedByAi
          ? 'Resumen guardado como documento del expediente.'
          : 'Constancia guardada en el expediente.',
      });
      setDraft(null);
      await loadDocuments();
    } catch (error) {
      showToast({ variant: 'danger', message: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardDraft = () => {
    setDraft(null);
    showToast({ variant: 'info', message: 'Borrador descartado. No se guardó nada.' });
  };

  const handleToggleVisibility = async (doc) => {
    try {
      await documentsApi.setVisibility(doc.id, !doc.visibleToClient);
      showToast({
        variant: 'success',
        message: !doc.visibleToClient
          ? 'Documento ahora visible para el cliente.'
          : 'Documento marcado como solo interno del estudio.',
      });
      await loadDocuments();
    } catch (error) {
      showToast({ variant: 'danger', message: error.message || 'No se pudo cambiar la visibilidad.' });
    }
  };

  const visibleDocuments =
    currentUser?.role === 'cliente'
      ? documents.filter((doc) => doc.visibleToClient !== false)
      : documents;

  const handleDeleteConfirmed = async () => {
    const doc = pendingDelete;
    if (!doc) return;
    await documentsApi.remove(doc.id);
    showToast({ variant: 'success', message: 'Documento eliminado.' });
    setPendingDelete(null);
    await loadDocuments();
  };

  return (
    <section className="app-panel case-docs">
      <h3 className="app-panel__title">Documentos</h3>

      {canWrite ? (
        <div className="case-docs__toolbar">
          {isClosed ? (
            <p className="case-docs__hint">
              El expediente está cerrado: no admite la subida de documentos nuevos.
            </p>
          ) : (
            <form className="case-docs__form" onSubmit={handleUpload}>
              <div
                className={`case-docs__dropzone${dragActive ? ' case-docs__dropzone--active' : ''}`}
                role="button"
                tabIndex={0}
                aria-label="Zona para arrastrar o elegir un archivo PDF"
                onClick={openFilePicker}
                onKeyDown={handleDropzoneKeyDown}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  key={fileInputKey}
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                  aria-label="Archivo PDF o imagen JPG/PNG (hasta 10 MB)"
                  hidden
                  onChange={handleFileInputChange}
                />
                <span className="case-docs__dropzone-title">
                  Arrastrá un PDF o imagen (JPG/PNG) acá
                </span>
                <span className="case-docs__dropzone-subtitle">
                  Escritos SISFE, DNI, recibos o presupuestos · máx. 10 MB
                </span>
              </div>
              {file ? (
                <p className="case-docs__staged">
                  Listo para subir: {file.name}
                  <button
                    type="button"
                    className="app-button app-button--secondary case-docs__unstage"
                    onClick={handleUnstageFile}
                  >
                    Quitar
                  </button>
                </p>
              ) : null}
              <div className="case-docs__upload-row">
                <Form.Select
                  className="case-docs__field"
                  aria-label="Tipo de documento"
                  value={typeValue}
                  onChange={(event) => setTypeValue(event.target.value)}
                >
                  <option value="">Seleccionar tipo</option>
                  {DOCUMENT_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Form.Select>
                <button
                  type="submit"
                  className="app-button app-button--primary"
                  disabled={uploading}
                >
                  {uploading ? 'Subiendo...' : 'Subir documento'}
                </button>
              </div>
            </form>
          )}
          <div className="case-docs__generate">
            <button
              type="button"
              className="app-button app-button--primary"
              disabled={generating || saving}
              onClick={() => handleGenerate('summary')}
            >
              {generating ? 'Generando...' : 'Generar resumen con IA'}
            </button>
            <button
              type="button"
              className="app-button app-button--secondary"
              disabled={generating || saving}
              onClick={() => handleGenerate('constancia')}
            >
              {generating ? 'Generando...' : 'Generar constancia'}
            </button>
          </div>
        </div>
      ) : null}

      {draft && canWrite ? (
        <div className="case-docs__draft">
          <h4 className="case-docs__draft-title">
            {draft.generatedByAi ? 'Borrador del resumen con IA' : 'Borrador de constancia'}
          </h4>
          <div className="case-docs__preview">
            <object data={draftObjectUrl} type="application/pdf" width="100%" height="420">
              Tu navegador no puede mostrar el PDF en esta vista.
            </object>
          </div>
          {draft.generatedByAi && draft.summaryText ? (
            <details className="case-docs__draft-summary">
              <summary>Ver texto del resumen</summary>
              <p>{draft.summaryText}</p>
            </details>
          ) : null}
          <div className="case-docs__draft-actions">
            <button
              type="button"
              className="app-button app-button--primary"
              disabled={saving}
              onClick={handleSaveDraft}
            >
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              type="button"
              className="app-button app-button--secondary"
              disabled={saving}
              onClick={handleDiscardDraft}
            >
              Descartar
            </button>
          </div>
          <p className="case-docs__draft-note">Nada queda guardado hasta que toques Guardar.</p>
        </div>
      ) : null}

      {loading ? (
        <SkeletonRows rows={3} />
      ) : visibleDocuments.length === 0 ? (
        <EmptyState
          title="No hay documentos"
          message="Este expediente todavía no tiene documentos adjuntos."
        />
      ) : (
        <ul className="case-docs__list">
          {visibleDocuments.map((doc) => {
            const docState = getDocumentState(doc);
            return (
              <li key={doc.id} className="case-docs__row">
                <div className="case-docs__info">
                  <span className="case-docs__name">
                    {doc.fileName}
                    {doc.generatedByAi ? (
                      <span className="case-docs__tag" title="Documento generado con IA">
                        IA
                      </span>
                    ) : null}
                    {canWrite && (
                      <span
                        className="case-docs__tag"
                        style={{
                          marginLeft: 8,
                          background:
                            doc.visibleToClient === false
                              ? 'rgba(245, 158, 11, 0.16)'
                              : 'rgba(52, 211, 153, 0.16)',
                          borderColor:
                            doc.visibleToClient === false
                              ? 'rgba(245, 158, 11, 0.45)'
                              : 'rgba(52, 211, 153, 0.45)',
                        }}
                      >
                        {doc.visibleToClient === false ? 'Solo interno' : 'Visible cliente'}
                      </span>
                    )}
                  </span>
                  <span className="case-docs__meta">
                    {getTypeLabel(doc.type)} · {formatDate(doc.uploadDate, preferences.dateFormat)}{' '}
                    · {formatFileSize(doc.sizeBytes)}
                  </span>
                </div>
                <div className="case-docs__actions">
                  {docState ? (
                    <span className={`cases-item__status ${docState.className} case-docs__badge`}>
                      {docState.label}
                    </span>
                  ) : null}
                  {canWrite ? (
                    <button
                      type="button"
                      className="app-button app-button--secondary"
                      onClick={() => handleToggleVisibility(doc)}
                    >
                      {doc.visibleToClient === false ? 'Mostrar a cliente' : 'Marcar interno'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="app-button app-button--secondary"
                    disabled={loadingPreviewId === doc.id}
                    onClick={() => handlePreview(doc)}
                  >
                    {loadingPreviewId === doc.id ? 'Abriendo...' : 'Vista previa'}
                  </button>
                  <button
                    type="button"
                    className="app-button app-button--secondary"
                    disabled={downloadingId === doc.id}
                    onClick={() => handleDownload(doc)}
                  >
                    {downloadingId === doc.id ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-1" aria-hidden="true" />
                        Descargando...
                      </>
                    ) : (
                      'Descargar'
                    )}
                  </button>
                  {canWrite ? (
                    <button
                      type="button"
                      className="app-button app-button--secondary case-docs__button--danger"
                      onClick={() => setPendingDelete(doc)}
                    >
                      Eliminar
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        show={Boolean(pendingDelete)}
        onHide={() => setPendingDelete(null)}
        onConfirm={handleDeleteConfirmed}
        title="Dar de baja"
        message="El registro queda desactivado y no se elimina físicamente. ¿Estás seguro que deseas dar de baja el documento"
        itemName={pendingDelete?.fileName}
        confirmLabel="Sí, dar de baja"
      />

      <Modal show={Boolean(previewDoc)} onHide={closePreview} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', wordBreak: 'break-word' }}>
            {previewDoc?.doc?.fileName}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: 12 }}>
          {previewDoc?.isImage ? (
            <img
              src={previewDoc.url}
              alt={previewDoc.doc?.fileName}
              style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: 8 }}
            />
          ) : previewDoc?.url ? (
            <object
              data={previewDoc.url}
              type="application/pdf"
              width="100%"
              height="520"
            >
              Tu navegador no puede mostrar el PDF acá. Usá el botón Descargar.
            </object>
          ) : null}
        </Modal.Body>
      </Modal>
    </section>
  );
};

export default CaseDocuments;
