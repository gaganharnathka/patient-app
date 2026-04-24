import { useState, useEffect } from "react";
import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc
} from "firebase/firestore";

function App() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [bed, setBed] = useState("");
  const [patients, setPatients] = useState([]);

  const [admissionTime, setAdmissionTime] = useState("");
  const [activeTab, setActiveTab] = useState("ACTIVE");

  const [search, setSearch] = useState("");
  const [bedFilter, setBedFilter] = useState("");

  const [file, setFile] = useState(null);
  const [reportName, setReportName] = useState("");

  const [dischargingPatient, setDischargingPatient] = useState(null);
  const [dischargeInput, setDischargeInput] = useState("");

  const [editingPatient, setEditingPatient] = useState(null);
  const [editName, setEditName] = useState("");
  const [editAge, setEditAge] = useState("");
  const [editBed, setEditBed] = useState("");
  const [editAdmission, setEditAdmission] = useState("");

  const [editingReport, setEditingReport] = useState(null);
  const [newReportName, setNewReportName] = useState("");

  const fetchPatients = async () => {
    const querySnapshot = await getDocs(collection(db, "patients"));
    const data = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setPatients(data);
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const isBedOccupied = (bedNumber, currentId = null) => {
    return patients.some(
      (p) =>
        p.bed === bedNumber &&
        p.status === "ACTIVE" &&
        p.id !== currentId
    );
  };

  // 🔥 Cloudinary upload
  const uploadToCloudinary = async () => {
    if (!file) return null;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "patient_upload");

    const res = await fetch(
      "https://api.cloudinary.com/v1_1/duzl1ttkb/upload",
      {
        method: "POST",
        body: formData
      }
    );

    const data = await res.json();
    return data.secure_url;
  };

  // ➕ Add patient
  const handleSubmit = async () => {
    if (!name || !age || !bed || !admissionTime) {
      alert("Fill all fields");
      return;
    }

    if (isBedOccupied(bed)) {
      alert("Bed already occupied");
      return;
    }

    let fileUrl = await uploadToCloudinary();

    await addDoc(collection(db, "patients"), {
      name,
      age,
      bed,
      status: "ACTIVE",
      admissionTime: new Date(admissionTime),
      dischargeTime: null,
      reports: fileUrl
        ? [{ name: reportName || file.name, url: fileUrl }]
        : []
    });

    setName("");
    setAge("");
    setBed("");
    setAdmissionTime("");
    setFile(null);
    setReportName("");

    fetchPatients();
  };

  // ➕ Add report later
  const addReport = async (patient) => {
    if (!file) {
      alert("Select file first");
      return;
    }

    const url = await uploadToCloudinary();

    const newReport = {
      name: reportName || file.name,
      url: url
    };

    const refDoc = doc(db, "patients", patient.id);

    await updateDoc(refDoc, {
      reports: [...(patient.reports || []), newReport]
    });

    setFile(null);
    setReportName("");

    fetchPatients();
  };

  // ✏️ Edit patient
  const openEdit = (p) => {
    setEditingPatient(p);
    setEditName(p.name);
    setEditAge(p.age);
    setEditBed(p.bed);
    setEditAdmission(
      p.admissionTime?.toDate().toISOString().slice(0, 16)
    );
  };

  const saveEdit = async () => {
    if (!editName || !editAge || !editBed || !editAdmission) {
      alert("Fill all fields");
      return;
    }

    if (isBedOccupied(editBed, editingPatient.id)) {
      alert("Bed already occupied");
      return;
    }

    const refDoc = doc(db, "patients", editingPatient.id);

    await updateDoc(refDoc, {
      name: editName,
      age: editAge,
      bed: editBed,
      admissionTime: new Date(editAdmission)
    });

    setEditingPatient(null);
    fetchPatients();
  };

  // 🔘 Discharge
  const openDischarge = (patient) => {
    setDischargingPatient(patient);
    setDischargeInput("");
  };

  const confirmDischarge = async () => {
    if (!dischargeInput) {
      alert("Select discharge time");
      return;
    }

    const refDoc = doc(db, "patients", dischargingPatient.id);

    await updateDoc(refDoc, {
      status: "DISCHARGED",
      dischargeTime: new Date(dischargeInput)
    });

    setDischargingPatient(null);
    fetchPatients();
  };

  // 🗑️ Delete
  const handleDelete = async (patient) => {
    if (!window.confirm("Delete patient?")) return;

    await deleteDoc(doc(db, "patients", patient.id));
    fetchPatients();
  };

  // ✏️ Update report name
  const updateReportName = async () => {
    const { patient, index } = editingReport;

    const updatedReports = [...(patient.reports || [])];
    updatedReports[index].name = newReportName;

    const refDoc = doc(db, "patients", patient.id);

    await updateDoc(refDoc, {
      reports: updatedReports
    });

    setEditingReport(null);
    setNewReportName("");
    fetchPatients();
  };

  // 🔍 Filter
  const filteredPatients = patients.filter((p) => {
    return (
      p.status === activeTab &&
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      (bedFilter === "" || p.bed.toString().includes(bedFilter))
    );
  });

  return (
    <div style={{ padding: 20, maxWidth: 500, margin: "auto" }}>
      <h2>AIIMS Rishikesh</h2>
      <h3>Dr Gagan Harnathka</h3>

      <h3>Add Patient</h3>

      <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} /><br /><br />
      <input placeholder="Age" value={age} onChange={(e) => setAge(e.target.value)} /><br /><br />
      <input placeholder="Bed" value={bed} onChange={(e) => setBed(e.target.value)} /><br /><br />

      <input type="datetime-local" value={admissionTime} onChange={(e) => setAdmissionTime(e.target.value)} /><br /><br />

      <input
        placeholder="Report name (e.g. CT Chest)"
        value={reportName}
        onChange={(e) => setReportName(e.target.value)}
      /><br /><br />

      <input type="file" onChange={(e) => setFile(e.target.files[0])} /><br /><br />

      <button onClick={handleSubmit}>Add Patient</button>

      <hr />

      <button onClick={() => setActiveTab("ACTIVE")}>Active</button>
      <button onClick={() => setActiveTab("DISCHARGED")}>Discharged</button>

      <br /><br />

      <input placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} /><br /><br />
      <input placeholder="Filter by bed" value={bedFilter} onChange={(e) => setBedFilter(e.target.value)} /><br /><br />

      {filteredPatients.map((p) => (
        <div key={p.id} style={{ border: "1px solid #ccc", marginBottom: 10, padding: 10 }}>
          <b>{p.name}</b><br />
          Age: {p.age}<br />
          Bed: {p.bed}<br />
          Admission: {p.admissionTime?.toDate().toLocaleString()}<br />
          Discharge: {p.dischargeTime ? p.dischargeTime.toDate().toLocaleString() : "—"}<br />

          {/* Reports */}
          {p.reports && p.reports.map((r, i) => (
            <div key={i}>
              <a href={r.url} target="_blank" rel="noreferrer">
                {r.name}
              </a>

              <button
                onClick={() => {
                  setEditingReport({ patient: p, index: i });
                  setNewReportName(r.name);
                }}
                style={{ marginLeft: 10 }}
              >
                Edit
              </button>
            </div>
          ))}

          <br />

          <input
            placeholder="Report name"
            value={reportName}
            onChange={(e) => setReportName(e.target.value)}
          /><br /><br />

          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          <button onClick={() => addReport(p)}>Upload Report</button>

          <br /><br />

          {p.status === "ACTIVE" && (
            <button onClick={() => openDischarge(p)}>Discharge</button>
          )}

          <button onClick={() => openEdit(p)}>Edit</button>

          <button onClick={() => handleDelete(p)} style={{ color: "red" }}>
            Delete
          </button>
        </div>
      ))}

      {/* Discharge Modal */}
      {dischargingPatient && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div style={{ background: "#fff", padding: 20 }}>
            <h3>Discharge</h3>
            <input type="datetime-local" value={dischargeInput} onChange={(e) => setDischargeInput(e.target.value)} /><br /><br />
            <button onClick={confirmDischarge}>Confirm</button>
            <button onClick={() => setDischargingPatient(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Edit Report Modal */}
      {editingReport && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div style={{ background: "#fff", padding: 20 }}>
            <h3>Edit Report Name</h3>

            <input value={newReportName} onChange={(e) => setNewReportName(e.target.value)} /><br /><br />

            <button onClick={updateReportName}>Save</button>
            <button onClick={() => setEditingReport(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Edit Patient Modal */}
      {editingPatient && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div style={{ background: "#fff", padding: 20 }}>
            <h3>Edit Patient</h3>

            <input value={editName} onChange={(e) => setEditName(e.target.value)} /><br /><br />
            <input value={editAge} onChange={(e) => setEditAge(e.target.value)} /><br /><br />
            <input value={editBed} onChange={(e) => setEditBed(e.target.value)} /><br /><br />

            <input type="datetime-local" value={editAdmission} onChange={(e) => setEditAdmission(e.target.value)} /><br /><br />

            <button onClick={saveEdit}>Save</button>
            <button onClick={() => setEditingPatient(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;