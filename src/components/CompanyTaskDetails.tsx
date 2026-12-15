import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/evaluation";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

export type CompanyTask = { task_id: string; title: string; category: string; task_discrip: string; requirements: string; created_at: string };

export function CompanyTaskDetails({ task, onClose }: { task: CompanyTask; onClose: () => void }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState(task);
  const refresh = () => {
    for (const key of ["tasks", "company-metrics", "all-subs", "all-openings", "all-evs", "started-tasks", "student-passed-count"]) void qc.invalidateQueries({ queryKey: [key] });
  };
  const save = useMutation({
    mutationFn: async () => {
      if (!draft.title.trim() || !draft.category.trim() || !draft.task_discrip.trim() || !draft.requirements.trim()) throw new Error("Title, category, description and requirements are required");
      const { error } = await supabase.from("tasks").update({ title: draft.title.trim(), category: draft.category.trim(), task_discrip: draft.task_discrip.trim(), requirements: draft.requirements.trim() }).eq("task_id", task.task_id).select("task_id").single();
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Task updated"); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update task"),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tasks").delete().eq("task_id", task.task_id).select("task_id").single();
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Task deleted"); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete task"),
  });
  return <>
    {editing ? <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="space-y-1"><Label htmlFor="detail-title">Title</Label><Input id="detail-title" required maxLength={150} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></div>
      <div className="space-y-1"><Label htmlFor="detail-category">Category</Label><Input id="detail-category" required value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} /></div>
      <div className="space-y-1"><Label htmlFor="detail-description">Description</Label><Textarea id="detail-description" required maxLength={3000} value={draft.task_discrip} onChange={(e) => setDraft({ ...draft, task_discrip: e.target.value })} /></div>
      <div className="space-y-1"><Label htmlFor="detail-requirements">Requirements — one per line</Label><Textarea id="detail-requirements" required rows={5} maxLength={5000} value={draft.requirements} onChange={(e) => setDraft({ ...draft, requirements: e.target.value })} /></div>
      <div className="flex gap-2"><Button type="submit" disabled={save.isPending}>Save changes</Button><Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel edit</Button></div>
    </form> : <div className="space-y-4">
      <Badge variant="secondary">{task.category}</Badge>
      <p className="text-xs text-muted-foreground">Published: {formatDateTime(task.created_at)}</p>
      <div><h3 className="font-medium">Description</h3><p className="mt-2 whitespace-pre-wrap text-sm">{task.task_discrip}</p></div>
      <div><h3 className="font-medium">Requirements</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{task.requirements?.split("\n").filter(Boolean).map((r, i) => <li key={i}>{r}</li>)}</ul></div>
      <div className="flex gap-2 border-t pt-4"><Button variant="destructive" onClick={() => setConfirm(true)}>Delete Task</Button><Button variant="outline" onClick={() => setEditing(true)}>Edit Task</Button></div>
    </div>}
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this task permanently?</AlertDialogTitle><AlertDialogDescription>This cannot be undone. Related student applications, openings, submissions and evaluations may also be deleted.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel><Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>{remove.isPending ? "Deleting…" : "Confirm deletion"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}