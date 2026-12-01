import Link from "next/link";
import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import {
  createBlogPostAction,
  setBlogPostPublishedAction,
} from "@/app/(admin)/staff/actions";
import { ImageUploadInput } from "@/components/layouts/image-upload-input";
import { RichTextEditor } from "@/components/layouts/rich-text-editor";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

export default function BlogPage() {
  return (
    <AdminPageBoundary>
      <BlogPageContent />
    </AdminPageBoundary>
  );
}

async function BlogPageContent() {
  const workspace = await requireAdminWorkspace();
  const posts = await prisma.blogPost.findMany({
    where: { restaurantId: workspace.restaurant.id },
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      imageUrl: true,
      isPublished: true,
      updatedAt: true,
    },
  });
  const canManage = workspace.principal.role === "OWNER" || workspace.principal.role === "ADMIN";

  return (
    <AdminPage title="Blog" description="Draft and manage restaurant stories. Published posts appear in the public journal.">
      <div className="admin-module-grid">
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Posts</h3><span>{posts.length} total</span></div>
          <div className="admin-record-list">
            {posts.map((post) => (
              <article className="admin-record" key={post.id}>
                <div>
                  <strong>{post.title}</strong>
                  <p>/{post.slug} · {post.excerpt || "No excerpt"} · Updated {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: workspace.restaurant.timezone }).format(post.updatedAt)}</p>
                </div>
                {canManage ? (
                  <Link className="admin-secondary-button" href={`/staff/blog/${post.id}/edit`}>
                    Edit
                  </Link>
                ) : null}
                <span className={`admin-badge ${post.isPublished ? "is-success" : "is-muted"}`}>{post.isPublished ? "Published" : "Draft"}</span>
                {canManage ? <form action={setBlogPostPublishedAction}><input name="id" type="hidden" value={post.id} /><input name="isPublished" type="hidden" value={String(!post.isPublished)} /><button className="admin-secondary-button" type="submit">{post.isPublished ? "Unpublish" : "Publish"}</button></form> : null}
              </article>
            ))}
            {!posts.length ? <p className="admin-empty-state">No blog posts have been drafted.</p> : null}
          </div>
        </section>
        {canManage ? (
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel-heading"><h3>Write a post</h3></div>
            <form action={createBlogPostAction} className="admin-form">
              <label>Title<input maxLength={180} name="title" required /></label>
              <label>Excerpt<textarea maxLength={500} name="excerpt" rows={2} /></label>
              <ImageUploadInput defaultValue="" label="Featured" name="imageUrl" />
              <RichTextEditor label="Content" maximumLength={20000} name="body" />
              <button className="admin-primary-button" type="submit">Save draft</button>
            </form>
          </section>
        ) : null}
      </div>
    </AdminPage>
  );
}
