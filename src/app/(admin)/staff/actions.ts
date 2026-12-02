"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { OrderStatus, PaymentStatus } from "@/generated/prisma/enums";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { orderTransitions, parseOrderStatus } from "@/lib/admin/order-transitions";
import {
  HOME_PAGE_SLUG,
  type HomePageContent,
  defaultHomePageContent,
} from "@/lib/public/home-page-content";
import {
  parseRichTextContent,
  richTextPlainText,
  serializeRichTextContent,
} from "@/lib/public/rich-text";
import { RESERVED_PUBLIC_PAGE_SLUGS } from "@/lib/public/public-routes";
import { prisma } from "@/lib/prisma";

async function requireWorkspace() {
  return requireAdminWorkspace();
}

async function requireManager() {
  const workspace = await requireWorkspace();
  if (workspace.principal.role !== "OWNER" && workspace.principal.role !== "ADMIN") {
    throw new Error("Only restaurant owners and administrators can change settings.");
  }
  return workspace;
}

function requiredText(
  formData: FormData,
  key: string,
  label: string,
  maximumLength?: number,
) {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required.`);
  }
  const normalized = value.trim();
  if (maximumLength !== undefined && normalized.length > maximumLength) {
    throw new Error(`${label} must be ${maximumLength} characters or fewer.`);
  }
  return normalized;
}

function optionalText(formData: FormData, key: string, label: string, maximumLength: number) {
  const value = formData.get(key);
  if (value === null) return "";
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  const normalized = value.trim();
  if (normalized.length > maximumLength) {
    throw new Error(`${label} must be ${maximumLength} characters or fewer.`);
  }
  return normalized;
}

function requiredRichText(
  formData: FormData,
  key: string,
  label: string,
  maximumTextLength: number,
) {
  const value = formData.get(key);
  if (typeof value !== "string") throw new Error(`${label} is required.`);
  if (value.length > maximumTextLength * 20 + 2048) {
    throw new Error(`${label} is too large.`);
  }

  const document = parseRichTextContent(value, maximumTextLength);
  if (!richTextPlainText(document).trim()) throw new Error(`${label} is required.`);
  return serializeRichTextContent(document);
}

function parseInteger(value: string, label: string, minimum: number, maximum: number) {
  if (!/^\d+$/.test(value)) throw new Error(`${label} must be a whole number.`);
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < minimum || number > maximum) {
    throw new Error(`${label} must be between ${minimum} and ${maximum}.`);
  }
  return number;
}

function parseBoolean(formData: FormData, key: string, label: string) {
  const value = formData.get(key);
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`${label} must be true or false.`);
}

function redirectWithNotice(path: string, notice: string, subject: string): never {
  const query = new URLSearchParams({ notice, subject });
  redirect(`${path}?${query.toString()}`);
}

function toSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

function websitePageSlug(formData: FormData, existingSlug?: string) {
  const slug = toSlug(requiredText(formData, "slug", "Page slug", 120));
  if (!slug) throw new Error("Page slug must contain letters or numbers.");
  if (slug !== existingSlug && RESERVED_PUBLIC_PAGE_SLUGS.has(slug)) {
    if (slug === HOME_PAGE_SLUG) throw new Error("The home page is managed in the landing page editor.");
    throw new Error(`The "${slug}" URL is reserved for a built-in page.`);
  }
  return slug;
}

function parsePriceMinor(value: string) {
  const match = value.trim().match(/^(\d{1,7})(?:\.(\d{1,2}))?$/);
  if (!match) throw new Error("Price must be a positive amount with up to two decimals.");
  const minor = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(minor) || minor <= 0) {
    throw new Error("Price must be greater than zero.");
  }
  return minor;
}

function imageSource(formData: FormData, key: string, label: string) {
  const value = optionalText(formData, key, label, 2048);
  if (!value) return "";
  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.split("/").includes("..") &&
    !/[\\\u0000-\u001f"'()]/.test(value)
  ) {
    return value;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be an HTTPS image URL or a path inside /public.`);
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error(`${label} must be an HTTPS image URL or a path inside /public.`);
  }
  return url.href;
}

function homepageHref(formData: FormData, key: string, label: string) {
  const value = requiredText(formData, key, label, 500);
  if (/^#[a-zA-Z0-9_-]+$/.test(value)) return value;
  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.split("/").includes("..") &&
    !/[\\\u0000-\u001f]/.test(value)
  ) {
    return value;
  }
  if (/^(tel|mailto):[^\s]+$/i.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be a site path, anchor, phone, email, or HTTPS URL.`);
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error(`${label} must be a site path, anchor, phone, email, or HTTPS URL.`);
  }
  return url.href;
}

export async function createTableAction(formData: FormData) {
  const workspace = await requireManager();
  const label = requiredText(formData, "label", "Table label", 40);
  const capacity = parseInteger(requiredText(formData, "capacity", "Capacity"), "Capacity", 1, 100);
  const area = optionalText(formData, "area", "Area", 80);

  await prisma.diningTable.create({
    data: { restaurantId: workspace.restaurant.id, label, capacity, area: area || null },
  });
  revalidatePath("/staff/tables");
  redirectWithNotice("/staff/tables", "table-created", label);
}

export async function setTableActiveAction(formData: FormData) {
  const workspace = await requireManager();
  const id = requiredText(formData, "id", "Table");
  const isActive = parseBoolean(formData, "isActive", "Table status");
  const table = await prisma.diningTable.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: { label: true },
  });
  if (!table) throw new Error("The requested table was not found.");
  const result = await prisma.diningTable.updateMany({
    where: { id, restaurantId: workspace.restaurant.id },
    data: { isActive },
  });
  if (result.count !== 1) throw new Error("The requested table was not found.");
  revalidatePath("/staff/tables");
  redirectWithNotice(
    "/staff/tables",
    isActive ? "table-activated" : "table-deactivated",
    table.label,
  );
}

export async function createCategoryAction(formData: FormData) {
  const workspace = await requireManager();
  const name = requiredText(formData, "name", "Category name", 100);
  const slug = toSlug(name);
  if (!slug) throw new Error("Category name must contain letters or numbers.");
  const description = optionalText(formData, "description", "Description", 500);

  await prisma.category.create({
    data: {
      restaurantId: workspace.restaurant.id,
      name,
      slug,
      description: description || null,
    },
  });
  revalidatePath("/staff/categories");
  revalidatePath("/staff/menu");
  redirectWithNotice("/staff/categories", "category-created", name);
}

export async function setCategoryActiveAction(formData: FormData) {
  const workspace = await requireManager();
  const id = requiredText(formData, "id", "Category");
  const isActive = parseBoolean(formData, "isActive", "Category visibility");
  const category = await prisma.category.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: { name: true },
  });
  if (!category) throw new Error("The requested category was not found.");
  const result = await prisma.category.updateMany({
    where: { id, restaurantId: workspace.restaurant.id },
    data: { isActive },
  });
  if (result.count !== 1) throw new Error("The requested category was not found.");
  revalidatePath("/staff/categories");
  revalidatePath("/staff/menu");
  redirectWithNotice(
    "/staff/categories",
    isActive ? "category-activated" : "category-hidden",
    category.name,
  );
}

export async function createMenuItemAction(formData: FormData) {
  const workspace = await requireManager();
  const name = requiredText(formData, "name", "Item name", 140);
  const categoryId = requiredText(formData, "categoryId", "Category");
  const priceMinor = parsePriceMinor(requiredText(formData, "price", "Price"));
  const description = optionalText(formData, "description", "Description", 1000);
  const slug = toSlug(name);
  if (!slug) throw new Error("Item name must contain letters or numbers.");

  const category = await prisma.category.findFirst({
    where: { id: categoryId, restaurantId: workspace.restaurant.id, isActive: true },
    select: { id: true },
  });
  if (!category) throw new Error("Choose an active category for this item.");

  await prisma.menuItem.create({
    data: {
      restaurantId: workspace.restaurant.id,
      categoryId,
      name,
      slug,
      priceMinor,
      description: description || null,
    },
  });
  revalidatePath("/staff/menu");
  redirectWithNotice("/staff/menu", "menu-item-created", name);
}

export async function setMenuAvailabilityAction(formData: FormData) {
  const workspace = await requireManager();
  const id = requiredText(formData, "id", "Menu item");
  const isAvailable = parseBoolean(formData, "isAvailable", "Menu item availability");
  const menuItem = await prisma.menuItem.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: { name: true },
  });
  if (!menuItem) throw new Error("The requested menu item was not found.");
  const result = await prisma.menuItem.updateMany({
    where: { id, restaurantId: workspace.restaurant.id },
    data: { isAvailable },
  });
  if (result.count !== 1) throw new Error("The requested menu item was not found.");
  revalidatePath("/staff/menu");
  redirectWithNotice(
    "/staff/menu",
    isAvailable ? "menu-item-available" : "menu-item-unavailable",
    menuItem.name,
  );
}

export async function updateOrderStatusAction(
  _previousState: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  const workspace = await requireWorkspace();
  const orderId = requiredText(formData, "orderId", "Order");
  const nextStatus = parseOrderStatus(requiredText(formData, "status", "Status"));
  if (!nextStatus) return { error: "Choose a valid order status." };

  const result = await prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findFirst({
      where: { id: orderId, restaurantId: workspace.restaurant.id },
      select: { id: true, status: true, orderNumber: true },
    });
    if (!order) return { error: "The requested order was not found." };
    if (!orderTransitions[order.status].includes(nextStatus)) {
      return {
        error:
          order.status === nextStatus
            ? `Order ${order.orderNumber} is already ${order.status}. Choose an available next status.`
            : `Order ${order.orderNumber} has moved to ${order.status}. Refresh and choose an available next status.`,
      };
    }

    await transaction.order.update({
      where: { id_restaurantId: { id: order.id, restaurantId: workspace.restaurant.id } },
      data: { status: nextStatus },
    });
    await transaction.orderStatusEvent.create({
      data: {
        restaurantId: workspace.restaurant.id,
        orderId: order.id,
        fromStatus: order.status,
        toStatus: nextStatus,
        actorType: "STAFF",
        actorUserId: workspace.principal.userId,
        actorRoleAtTime: workspace.principal.role,
      },
    });
    await transaction.auditEvent.create({
      data: {
        restaurantId: workspace.restaurant.id,
        actorUserId: workspace.principal.userId,
        action: "order.status_changed",
        targetType: "Order",
        targetId: order.id,
        metadata: { orderNumber: order.orderNumber, from: order.status, to: nextStatus },
      },
    });
    return { error: "" };
  });

  if (result.error) {
    revalidatePath("/staff/orders");
    return result;
  }

  revalidatePath("/staff");
  revalidatePath("/staff/orders");
  revalidatePath("/staff/reports");
  return result;
}

export async function markOrderPaymentReceivedAction(
  _previousState: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  const workspace = await requireWorkspace();
  const orderId = requiredText(formData, "orderId", "Order");

  const result = await prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findFirst({
      where: { id: orderId, restaurantId: workspace.restaurant.id },
      select: { id: true, orderNumber: true, status: true, paymentStatus: true },
    });
    if (!order) return { error: "The requested order was not found." };
    if (order.paymentStatus !== PaymentStatus.PENDING) {
      return { error: "This order's payment is no longer pending. Refresh and try again." };
    }
    if (order.status !== OrderStatus.COMPLETED) {
      return { error: "Payment can be marked as paid only after the order is completed." };
    }

    const updated = await transaction.order.updateMany({
      where: {
        id: order.id,
        restaurantId: workspace.restaurant.id,
        paymentStatus: PaymentStatus.PENDING,
        status: OrderStatus.COMPLETED,
      },
      data: { paymentStatus: PaymentStatus.PAID },
    });
    if (updated.count !== 1) {
      return { error: "The order changed while recording payment. Refresh and try again." };
    }

    await transaction.auditEvent.create({
      data: {
        restaurantId: workspace.restaurant.id,
        actorUserId: workspace.principal.userId,
        action: "order.payment_status_changed",
        targetType: "Order",
        targetId: order.id,
        metadata: {
          orderNumber: order.orderNumber,
          from: PaymentStatus.PENDING,
          to: PaymentStatus.PAID,
        },
      },
    });

    return { error: "" };
  });

  if (result.error) return result;

  revalidatePath("/staff");
  revalidatePath("/staff/orders");
  revalidatePath("/staff/reports");
  return result;
}

export async function createBlogPostAction(formData: FormData) {
  const workspace = await requireManager();
  const title = requiredText(formData, "title", "Post title", 180);
  const body = requiredRichText(formData, "body", "Post content", 20000);
  const excerpt = optionalText(formData, "excerpt", "Excerpt", 500);
  const imageUrl = imageSource(formData, "imageUrl", "Featured image");
  const slug = toSlug(title);
  if (!slug) throw new Error("Post title must contain letters or numbers.");

  await prisma.blogPost.create({
    data: {
      restaurantId: workspace.restaurant.id,
      title,
      slug,
      body,
      excerpt: excerpt || null,
      imageUrl: imageUrl || null,
    },
  });
  revalidatePath("/staff/blog");
}

export async function updateBlogPostAction(formData: FormData) {
  const workspace = await requireManager();
  const id = requiredText(formData, "id", "Post");
  const title = requiredText(formData, "title", "Post title", 180);
  const body = requiredRichText(formData, "body", "Post content", 20000);
  const excerpt = optionalText(formData, "excerpt", "Excerpt", 500);
  const imageUrl = imageSource(formData, "imageUrl", "Featured image");
  const post = await prisma.blogPost.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: { slug: true },
  });
  if (!post) throw new Error("The requested post was not found.");

  const result = await prisma.blogPost.updateMany({
    where: { id, restaurantId: workspace.restaurant.id },
    data: {
      title,
      excerpt: excerpt || null,
      body,
      imageUrl: imageUrl || null,
    },
  });
  if (result.count !== 1) throw new Error("The requested post was not found.");
  revalidatePath("/staff/blog");
  revalidatePath(`/staff/blog/${id}/edit`);
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${post.slug}`);
}

export async function setBlogPostPublishedAction(formData: FormData) {
  const workspace = await requireManager();
  const id = requiredText(formData, "id", "Post");
  const isPublished = parseBoolean(formData, "isPublished", "Post status");
  const post = await prisma.blogPost.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: { slug: true },
  });
  if (!post) throw new Error("The requested post was not found.");
  const result = await prisma.blogPost.updateMany({
    where: { id, restaurantId: workspace.restaurant.id },
    data: { isPublished, publishedAt: isPublished ? new Date() : null },
  });
  if (result.count !== 1) throw new Error("The requested post was not found.");
  revalidatePath("/staff/blog");
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${post.slug}`);
}

export async function createWebsitePageAction(formData: FormData) {
  const workspace = await requireManager();
  const title = requiredText(formData, "title", "Page title", 180);
  const content = requiredRichText(formData, "content", "Page content", 30000);
  const slug = websitePageSlug(formData);

  await prisma.websitePage.create({
    data: {
      restaurantId: workspace.restaurant.id,
      title,
      slug,
      content,
    },
  });
  revalidatePath("/staff/website");
}

export async function updateWebsitePageAction(formData: FormData) {
  const workspace = await requireManager();
  const id = requiredText(formData, "id", "Website page");
  const title = requiredText(formData, "title", "Page title", 180);
  const content = requiredRichText(formData, "content", "Page content", 30000);
  const page = await prisma.websitePage.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: { slug: true },
  });
  if (!page) throw new Error("The requested website page was not found.");

  const slug = websitePageSlug(formData, page.slug);
  if (slug !== page.slug) {
    const existingPage = await prisma.websitePage.findFirst({
      where: { restaurantId: workspace.restaurant.id, slug, id: { not: id } },
      select: { id: true },
    });
    if (existingPage) throw new Error("A content page already uses this URL.");
  }

  const result = await prisma.websitePage.updateMany({
    where: { id, restaurantId: workspace.restaurant.id },
    data: { title, slug, content },
  });
  if (result.count !== 1) throw new Error("The requested website page was not found.");
  revalidatePath("/staff/website");
  revalidatePath(`/staff/website/${id}/edit`);
  revalidatePath("/");
  revalidatePath(`/${page.slug}`);
  revalidatePath(`/${slug}`);
}

export async function saveHomepageContentAction(formData: FormData) {
  const workspace = await requireManager();
  const text = (key: string, label: string, maximumLength = 500) =>
    requiredText(formData, key, label, maximumLength);
  const optional = (key: string, label: string, maximumLength = 500) =>
    optionalText(formData, key, label, maximumLength);
  const image = (key: string, label: string) => imageSource(formData, key, label);
  const card = (prefix: string, index: number, label: string) => ({
    title: text(`${prefix}${index}Title`, `${label} title`, 120),
    description: text(`${prefix}${index}Description`, `${label} description`, 600),
    imageUrl: image(`${prefix}${index}ImageUrl`, `${label} image`),
  });

  const visitEmail = optional("visitEmail", "Contact email", 320).toLowerCase();
  if (visitEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visitEmail)) {
    throw new Error("Enter a valid contact email address.");
  }

  const content: HomePageContent = {
    siteTitle: text("siteTitle", "Page title", 120),
    siteDescription: text("siteDescription", "Page description", 300),
    logoText: text("logoText", "Logo text", 40),
    logoAccent: text("logoAccent", "Logo accent", 40),
    logoImageUrl: image("logoImageUrl", "Logo image"),
    navStoryLabel: text("navStoryLabel", "Story navigation label", 40),
    navKitchenLabel: text("navKitchenLabel", "Kitchen navigation label", 40),
    navTeamLabel: text("navTeamLabel", "People navigation label", 40),
    navVisitLabel: text("navVisitLabel", "Visit navigation label", 40),
    headerCtaLabel: text("headerCtaLabel", "Header button label", 80),
    headerCtaHref: homepageHref(formData, "headerCtaHref", "Header button link"),
    heroEyebrow: text("heroEyebrow", "Hero eyebrow", 120),
    heroLineOne: text("heroLineOne", "Hero heading line one", 80),
    heroLineTwo: text("heroLineTwo", "Hero heading line two", 80),
    heroAccent: text("heroAccent", "Hero accent heading", 80),
    heroDescription: text("heroDescription", "Hero description", 600),
    heroCaption: text("heroCaption", "Hero caption", 120),
    heroCtaLabel: text("heroCtaLabel", "Hero button label", 80),
    heroCtaHref: homepageHref(formData, "heroCtaHref", "Hero button link"),
    heroImageUrl: image("heroImageUrl", "Hero image"),
    ribbonLineOne: text("ribbonLineOne", "First ribbon line", 80),
    ribbonLineTwo: text("ribbonLineTwo", "Second ribbon line", 80),
    ribbonLineThree: text("ribbonLineThree", "Third ribbon line", 80),
    storyEyebrow: text("storyEyebrow", "Story eyebrow", 120),
    storyTitle: text("storyTitle", "Story heading", 160),
    storyDescription: text("storyDescription", "Story description", 1200),
    storyImageUrl: image("storyImageUrl", "Story image"),
    storyStats: defaultHomePageContent.storyStats.map((_, index) => ({
      value: text(`storyStat${index + 1}Value`, `Story stat ${index + 1}`, 30),
      label: text(`storyStat${index + 1}Label`, `Story stat ${index + 1} label`, 80),
    })),
    manifestoText: text("manifestoText", "Kitchen note", 1000),
    manifestoEyebrow: text("manifestoEyebrow", "Kitchen note eyebrow", 120),
    manifestoAttribution: text("manifestoAttribution", "Kitchen note attribution", 120),
    manifestoImageUrl: image("manifestoImageUrl", "Kitchen note image"),
    pillarsEyebrow: text("pillarsEyebrow", "Pillars eyebrow", 120),
    pillarsTitle: text("pillarsTitle", "Pillars heading", 160),
    pillars: defaultHomePageContent.pillars.map((_, index) =>
      card("pillar", index + 1, `Pillar ${index + 1}`),
    ),
    creationsEyebrow: text("creationsEyebrow", "Creations eyebrow", 120),
    creationsTitle: text("creationsTitle", "Creations heading", 160),
    creationsDescription: text("creationsDescription", "Creations description", 600),
    creations: defaultHomePageContent.creations.map((_, index) =>
      card("creation", index + 1, `Creation ${index + 1}`),
    ),
    teamEyebrow: text("teamEyebrow", "Team eyebrow", 120),
    teamTitle: text("teamTitle", "Team heading", 160),
    teamDescription: text("teamDescription", "Team description", 600),
    team: defaultHomePageContent.team.map((_, index) => ({
      ...card("team", index + 1, `Team member ${index + 1}`),
    })),
    roomEyebrow: text("roomEyebrow", "Dining room eyebrow", 120),
    roomTitle: text("roomTitle", "Dining room heading", 160),
    roomDescription: text("roomDescription", "Dining room description", 800),
    roomCtaLabel: text("roomCtaLabel", "Dining room link label", 80),
    roomImageOneUrl: image("roomImageOneUrl", "Dining room image one"),
    roomImageTwoUrl: image("roomImageTwoUrl", "Dining room image two"),
    roomPoints: [1, 2, 3].map((index) =>
      text(`roomPoint${index}`, `Dining room detail ${index}`, 100),
    ),
    galleryEyebrow: text("galleryEyebrow", "Gallery eyebrow", 120),
    galleryTitle: text("galleryTitle", "Gallery heading", 160),
    galleryImages: defaultHomePageContent.galleryImages.map((_, index) => ({
      imageUrl: image(`gallery${index + 1}ImageUrl`, `Gallery image ${index + 1}`),
      alt: text(`gallery${index + 1}Alt`, `Gallery image ${index + 1} description`, 160),
    })),
    valuesEyebrow: text("valuesEyebrow", "Values eyebrow", 120),
    valuesTitle: text("valuesTitle", "Values heading", 160),
    values: defaultHomePageContent.values.map((_, index) => ({
      title: text(`value${index + 1}Title`, `Value ${index + 1} title`, 120),
      description: text(`value${index + 1}Description`, `Value ${index + 1} description`, 500),
    })),
    hoursEyebrow: text("hoursEyebrow", "Hours eyebrow", 120),
    hoursTitle: text("hoursTitle", "Hours heading", 160),
    hoursDescription: text("hoursDescription", "Hours description", 600),
    hours: defaultHomePageContent.hours.map((_, index) => ({
      day: text(`hours${index + 1}Day`, `Hours row ${index + 1} day`, 80),
      time: text(`hours${index + 1}Time`, `Hours row ${index + 1} time`, 100),
    })),
    hoursImageUrl: image("hoursImageUrl", "Opening hours image"),
    visitEyebrow: text("visitEyebrow", "Visit eyebrow", 120),
    visitTitle: text("visitTitle", "Visit heading", 160),
    visitAddress: text("visitAddress", "Address", 500),
    visitPhone: optional("visitPhone", "Contact phone", 32),
    visitEmail,
    visitImageUrl: image("visitImageUrl", "Visit image"),
    newsletterEyebrow: text("newsletterEyebrow", "Newsletter eyebrow", 120),
    newsletterTitle: text("newsletterTitle", "Newsletter heading", 160),
    newsletterDescription: text("newsletterDescription", "Newsletter description", 600),
    newsletterCtaLabel: text("newsletterCtaLabel", "Newsletter button label", 80),
    newsletterCtaHref: homepageHref(formData, "newsletterCtaHref", "Newsletter button link"),
    footerTagline: text("footerTagline", "Footer tagline", 200),
    footerCopyright: text("footerCopyright", "Footer copyright", 200),
  };
  const contentJson = JSON.stringify(content);

  await prisma.websitePage.upsert({
    where: {
      restaurantId_slug: {
        restaurantId: workspace.restaurant.id,
        slug: HOME_PAGE_SLUG,
      },
    },
    create: {
      restaurantId: workspace.restaurant.id,
      slug: HOME_PAGE_SLUG,
      title: "Homepage",
      content: contentJson,
      isPublished: true,
    },
    update: { title: "Homepage", content: contentJson, isPublished: true },
  });
  revalidatePath("/");
  revalidatePath("/staff/website");
}

export async function setWebsitePagePublishedAction(formData: FormData) {
  const workspace = await requireManager();
  const id = requiredText(formData, "id", "Website page");
  const isPublished = parseBoolean(formData, "isPublished", "Website page status");
  const page = await prisma.websitePage.findFirst({
    where: { id, restaurantId: workspace.restaurant.id },
    select: { slug: true },
  });
  if (!page) throw new Error("The requested website page was not found.");
  const result = await prisma.websitePage.updateMany({
    where: { id, restaurantId: workspace.restaurant.id },
    data: { isPublished },
  });
  if (result.count !== 1) throw new Error("The requested website page was not found.");
  revalidatePath("/staff/website");
  revalidatePath("/");
  revalidatePath(`/${page.slug}`);
}
