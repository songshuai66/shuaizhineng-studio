import ProjectFormModal from './components/ProjectFormModal';
import ProjectDetailModal from './components/ProjectDetailModal';
import ExpenseQuickModal from './components/ExpenseQuickModal';
import InspectionQuickModal from './components/InspectionQuickModal';

export default function ProjectModals({
  modalOpen, setModalOpen, editItem, setEditItem, form, handleSubmit,
  customers, setCustomers, users, configMap, statuses, statusColors,
  detailItem, setDetailItem, detailNodes, detailExpenses, detailInspections, detailAcceptances,
  expenseModalOpen, setExpenseModalOpen, expenseProject, expenseForm, submitExpense,
  inspectionModalOpen, setInspectionModalOpen, inspectionProject, inspectionPhotos, setInspectionPhotos, inspectionForm, submitInspection,
}) {
  return (<>
    <ProjectFormModal
      open={modalOpen}
      editItem={editItem}
      form={form}
      customers={customers}
      users={users}
      configMap={configMap}
      statuses={statuses}
      onOk={handleSubmit}
      onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }}
    />
    <ProjectDetailModal
      open={!!detailItem}
      detailItem={detailItem}
      onClose={() => setDetailItem(null)}
      customers={customers}
      users={users}
      configMap={configMap}
      statusColors={statusColors}
      detailNodes={detailNodes}
      detailExpenses={detailExpenses}
      detailInspections={detailInspections}
      detailAcceptances={detailAcceptances}
    />
    <ExpenseQuickModal
      open={expenseModalOpen}
      expenseProject={expenseProject}
      form={expenseForm}
      onOk={submitExpense}
      onCancel={() => { setExpenseModalOpen(false); expenseForm.resetFields(); }}
    />
    <InspectionQuickModal
      open={inspectionModalOpen}
      inspectionProject={inspectionProject}
      photos={inspectionPhotos}
      setPhotos={setInspectionPhotos}
      form={inspectionForm}
      onOk={submitInspection}
      onCancel={() => { setInspectionModalOpen(false); setInspectionPhotos([]); inspectionForm.resetFields(); }}
    />
  </>);
}
