import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateBlogPostAction } from "@/app/(admin)/staff/actions";
import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { ImageUploadInput } from "@/components/layouts/image-upload-input";
import { RichTextEditor } from "@/components/layouts/rich-text-editor";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

type EditBlogPostPageProps = {
  params: Promise<{ id: string }>;
};

export default function EditBlogPostPage(props: EditBlogPostPageProps) {
  return (
    <AdminPageBoundary>
      <EditBlogPostPageContent {...props} />
    </AdminPageBoundary>
  );
}

async function EditBlogPostPageContent({
  params,
}: EditBlogPostPageProps) {
  const workspace = await requireAdminWorkspace();
  if (workspace.principal.role !== "OWNER" && workspace.principal.role !== "ADMIN") {
    redirect("/staff/blog");
  }

  const { id } = await params;
  const post = await prisma.blogPost.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      body: true,
      imageUrl: true,
      isPublished: true,
    },
  });
  if (!post) notFound();

  return (
    <AdminPage
      title="Edit blog post"
      description="Update the title, featured image, excerpt, and formatted content."
    >
      <section className="admin-panel admin-form-panel">
        <div className="admin-panel-heading">
          <h3>{post.title}</h3>
          <span>{post.isPublished ? "Published" : "Draft"}</span>
        </div>
        <p className="landing-editor-intro">
          The public URL stays /{post.slug} to keep existing links working.
        </p>
        <Link className="admin-secondary-button admin-edit-link" href="/staff/blog">
          Back to posts
        </Link>
        <form action={updateBlogPostAction} className="admin-form">
          <input name="id" type="hidden" value={post.id} />
          <label>
            Title
            <input defaultValue={post.title} maxLength={180} name="title" required />
          </label>
          <label>
            Excerpt
            <textarea defaultValue={post.excerpt ?? ""} maxLength={500} name="excerpt" rows={2} />
          </label>
          <ImageUploadInput
            defaultValue={post.imageUrl ?? ""}
            label="Featured image"
            name="imageUrl"
          />
          <RichTextEditor
            initialContent={post.body}
            label="Content"
            maximumLength={20000}
            name="body"
          />
          <button className="admin-primary-button" type="submit">Save changes</button>
        </form>
      </section>
    </AdminPage>
  );
}
