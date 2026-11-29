import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
} from "@mui/material";
import { api } from "../api";
import { FormDialog, Status } from "./UI";
export default function StaffApplications({ user }) {
  const [items, setItems] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [dialog, setDialog] = useState(null),
    [documents, setDocuments] = useState({});
  const load = async () => setItems(await api("/staff-applications"));
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);
  return (
    <div>
      <h2>Staff applications</h2>
      <p>
        Apply to help manage properties, viewings, agreements and maintenance.
        Only an administrator can approve access.
      </p>
      <Alert severity="info">
        Submit one or two readable document scans (JPEG, PNG or WebP, up to 1 MB
        each). Use qualifications or experience evidence; redact unnecessary
        identity numbers. Documents are private to you and administrators.
        Approval grants staff access across all branches; it does not grant
        admin privileges. Your existing rental history is retained. Approval
        replaces your client role; complete pending client-only agreement and
        checkout actions before accepting staff access.
      </Alert>
      {error && <Alert severity="error">{error}</Alert>}
      <Button onClick={() => load().catch((e) => setError(e.message))}>
        Refresh staff applications
      </Button>
      {user.role === "client" && !items.some((a) => a.status === "pending") && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const values = new FormData(form);
            setBusy(true);
            setError("");
            try {
              const files = values.getAll("documents");
              if (
                files.length < 1 ||
                files.length > 2 ||
                files.some((f) => !f.size || f.size > 1048576)
              )
                throw new Error("Choose one or two files, each at most 1 MB.");
              const docs = await Promise.all(
                files.map(async (f) => ({
                  name: f.name,
                  image: await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(f);
                  }),
                })),
              );
              await api("/staff-applications", {
                method: "POST",
                body: {
                  phone: values.get("phone"),
                  address: values.get("address"),
                  experience: values.get("experience"),
                  consent: values.get("consent") === "on",
                  documents: docs,
                },
              });
              form.reset();
              await load();
            } catch (e) {
              setError(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} style={{ border: 0, padding: 0 }}>
            <TextField
              fullWidth
              margin="normal"
              required
              name="phone"
              label="Contact phone"
            />
            <TextField
              fullWidth
              margin="normal"
              required
              name="address"
              label="Contact address"
              slotProps={{ htmlInput: { minLength: 10, maxLength: 500 } }}
            />
            <TextField
              fullWidth
              margin="normal"
              required
              multiline
              name="experience"
              label="Qualifications and experience"
              slotProps={{ htmlInput: { minLength: 20, maxLength: 3000 } }}
            />
            <p>Account email: {user.email}</p>
            <label>
              Verification documents
              <input
                required
                type="file"
                name="documents"
                multiple
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            <FormControlLabel
              control={<Checkbox required name="consent" />}
              label="I consent to administrator review of my contact information and submitted documents."
            />
            <Button type="submit" variant="contained">
              {busy ? "Submitting..." : "Submit staff application"}
            </Button>
          </fieldset>
        </form>
      )}
      {items.map((a) => (
        <article className="lease-card" key={a._id}>
          <h3>{a.applicant?.name}</h3>
          <Status value={a.status} />
          <p>
            {a.applicant?.email} | {a.phone}
          </p>
          <p>{a.address}</p>
          <p className="description">{a.experience}</p>
          {a.reviewNote && <p>Review: {a.reviewNote}</p>}
          {a.status === "approved" && (
            <Alert severity="success">
              Staff access approved. Sign out and sign in again to refresh the
              workspace.
            </Alert>
          )}
          <Button
            onClick={async () => {
              try {
                setDocuments((old) => ({ ...old, [a._id]: null }));
                const docs = await api(
                  "/staff-applications/" + a._id + "/documents",
                );
                setDocuments((old) => ({ ...old, [a._id]: docs }));
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            View submitted documents
          </Button>
          {documents[a._id]?.map((d) => (
            <p key={d.url}>
              <a href={d.url}>{d.name} (download private scan)</a>
            </p>
          ))}
          {user.role === "admin" && a.status === "pending" && (
            <Button onClick={() => setDialog(a)}>
              Review staff application
            </Button>
          )}
        </article>
      ))}
      {dialog && (
        <FormDialog
          title="Review documents and decide staff access"
          fields={[
            {
              name: "decision",
              label: "Decision",
              options: ["approved", "rejected"],
            },
            {
              name: "note",
              label: "Verification findings and decision reason",
              multiline: true,
              minLength: 10,
              maxLength: 1000,
            },
            {
              name: "confirmed",
              label: "I reviewed the documents and contact details",
              options: [{ value: "yes", label: "Yes, reviewed" }],
            },
          ]}
          onClose={() => setDialog(null)}
          onSave={async (values) => {
            await api("/staff-applications/" + dialog._id + "/review", {
              method: "POST",
              body: {
                decision: values.decision,
                note: values.note,
                documentsReviewed: values.confirmed === "yes",
              },
            });
            await load();
          }}
        />
      )}
    </div>
  );
}
