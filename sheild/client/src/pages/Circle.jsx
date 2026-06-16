import { useEffect, useState } from "react";
import API from "../api";
import Layout, { PageHeader } from "../components/Layout";
import { Plus, Trash2, Users, Phone } from "lucide-react";

export default function Circle() {
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState({
    contactName: "",
    contactPhone: "",
    relation: "",
    priority: 1,
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const fetchContacts = async () => {
    try {
      const { data } = await API.get("/circle");
      setContacts(data);
    } catch {
      showToast("Failed to load contacts");
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const addContact = async (e) => {
    e.preventDefault();
    if (!form.contactName || !form.contactPhone) return;

    setLoading(true);
    try {
      await API.post("/circle", form);
      setForm({ contactName: "", contactPhone: "", relation: "", priority: 1 });
      await fetchContacts();
      showToast("Guardian added successfully");
    } catch (e) {
      showToast(e.response?.data?.error || "Failed to add contact");
    } finally {
      setLoading(false);
    }
  };

  const removeContact = async (id) => {
    if (!window.confirm("Remove this contact?")) return;
    try {
      await API.delete(`/circle/${id}`);
      await fetchContacts();
      showToast("Contact removed");
    } catch {
      showToast("Failed to remove contact");
    }
  };

  return (
    <Layout>
      <PageHeader
        title="Trusted Circle"
        subtitle="People alerted during emergencies"
        icon={Users}
      />

      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl glass border border-sheild/30 text-sm">
          {toast}
        </div>
      )}

      <main className="max-w-lg mx-auto p-4 pb-32 space-y-6">
        <form onSubmit={addContact} className="glass rounded-2xl p-5 space-y-4 border border-sheild/20">
          <h2 className="font-bold">Add Emergency Contact</h2>

          <input
            className="input-field"
            placeholder="Full name (e.g. Mom)"
            value={form.contactName}
            onChange={(e) => setForm({ ...form, contactName: e.target.value })}
            required
          />
          <input
            type="tel"
            className="input-field"
            placeholder="+91 98765 43210"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              className="input-field"
              value={form.relation}
              onChange={(e) => setForm({ ...form, relation: e.target.value })}
            >
              <option value="">Relation</option>
              <option value="Family">Family</option>
              <option value="Friend">Friend</option>
              <option value="Roommate">Roommate</option>
              <option value="Colleague">Colleague</option>
              <option value="Other">Other</option>
            </select>
            <select
              className="input-field"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: parseInt(e.target.value) })}
            >
              <option value="1">High priority</option>
              <option value="2">Medium</option>
              <option value="3">Low</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-sheild to-coral rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Guardian
          </button>
        </form>

        <div className="space-y-3">
          <h2 className="font-bold">{contacts.length} Guardian{contacts.length !== 1 ? "s" : ""}</h2>
          {contacts.length === 0 ? (
            <div className="glass rounded-xl p-8 text-center text-white/50 border border-dashed border-white/15">
              <Users className="w-10 h-10 mx-auto mb-3 text-white/25" />
              <p>No contacts yet. Add someone you trust.</p>
            </div>
          ) : (
            contacts.map((contact) => (
              <div
                key={contact.id}
                className="glass rounded-xl p-4 flex justify-between items-center border border-white/10"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-sheild/20 flex items-center justify-center font-bold text-sheild">
                    {contact.contact_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold">{contact.contact_name}</p>
                    <p className="text-xs text-white/50 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {contact.contact_phone}
                      {contact.relation && ` · ${contact.relation}`}
                    </p>
                    {contact.priority === 1 && (
                      <span className="inline-block mt-1.5 px-2 py-0.5 bg-red-500/15 text-red-300 text-[10px] rounded-full font-medium">
                        High priority
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => removeContact(contact.id)}
                  className="p-2 hover:bg-red-500/20 rounded-lg transition text-red-400"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))
          )}
        </div>
      </main>
    </Layout>
  );
}
