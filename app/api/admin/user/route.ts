import "dotenv/config";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import getCachedUserRecords, { allUserRecordsTag } from "./cache-user-records"
import { getPermission } from "@/lib/check-permissions";

function normalizeIndianPhoneNumber(input: string) {
  const digits = input.replace(/\D/g, "");
  const nationalNumber =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;

  if (!/^[6-9]\d{9}$/.test(nationalNumber)) {
    throw new Error("SUPER_ADMIN_PHONE must be a valid Indian mobile number");
  }

  return `+91${nationalNumber}`;
}

export async function POST(request: Request) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session){
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const permission = await auth.api.userHasPermission({
        body: { permissions: { users: ["create"] } },
        headers: request.headers,
      });
      if (!permission.success) {
        return Response.json(
          { error: "You do not have permission to create milk records." },
          { status: 403 },
        );
      }
    
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return Response.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }

    const fields = body as Record<string, unknown>;
    const phoneInput = fields.mobile;
    const emailInput = fields.email;
    const nameInput = fields.name;
    const password = fields.password;
    const role = fields.role as string | undefined;

    if (
        typeof phoneInput !== "string" ||
        typeof emailInput !== "string" ||
        typeof nameInput !== "string" ||
        typeof password !== "string" ||
        typeof role !== "string"
    ) {
        return Response.json({ error: "Invalid request fields." }, { status: 400 });
    }

    const email = emailInput.trim();
    const name = nameInput.trim();

    if (!phoneInput.trim() || !email || !name || !password) {
        return Response.json({ error: "All fields are required." }, { status: 400 });
    }

    const phoneNumber = normalizeIndianPhoneNumber(phoneInput);
    const authContext = await auth.$context;
    const { minPasswordLength, maxPasswordLength } =
        authContext.password.config;

    if (
        password.length < minPasswordLength ||
        password.length > maxPasswordLength
    ) {
        throw new Error(
        `SUPER_ADMIN_PASSWORD must be between ${minPasswordLength} and ${maxPasswordLength} characters`,
        );
    }

    const passwordHash = await authContext.password.hash(password);
    const userId = crypto.randomUUID();

    const user = await prisma.$transaction(async (transaction) => {
        const existingUser = await transaction.user.findUnique({
        where: { phoneNumber },
        });
        if (existingUser) {
            return null;
        }
        return transaction.user.create({
            data: {
                id: userId,
                name,
                email,
                emailVerified: true,
                role: role,
                phoneNumber,
                phoneNumberVerified: true,
                accounts: {
                    create: {
                    id: crypto.randomUUID(),
                    accountId: userId,
                    providerId: "credential",
                    password: passwordHash,
                    },
                },
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                phoneNumber: true,
                createdAt: true,
            },
        });
    });
    if (!user) {
        return Response.json(
            { error: "User with this phone number already exists." },
            { status: 409 },
        );
    }

    revalidateTag(allUserRecordsTag, { expire: 0 });
    return Response.json(user, { status: 201 });
}
export async function GET(request :NextRequest){
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session){
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const permission = await auth.api.userHasPermission({
        body: { permissions: { users: ["create"] } },
        headers: request.headers,
      });
      if (!permission.success) {
        return Response.json(
          { error: "MF .You do not have permission to create User records.Fuck off" },
          { status: 403 },
        );
      } 
    const pagenumber = request.nextUrl.searchParams.get("page")
        ? parseInt(request.nextUrl.searchParams.get("page") as string)
        : 1;
    const username = request.nextUrl.searchParams.get("username") ?? "";
    const mobile = request.nextUrl.searchParams.get("mobile") ?? "";
    const response = await getCachedUserRecords(username, mobile, pagenumber);
    return Response.json(response.records);
    
}
export async function DELETE(request:NextRequest) {
    const permission = await getPermission("delete",request.headers)
    if (!permission.success){
        return Response.json(
          { error: "Really !You do not have permission to delete user record.Fuck off Mate" },
          { status: 403 },
        );
    }
    const body = await request.json();
    const {ids} = body;
    const response = await prisma.user.deleteMany(
        {
            where:{
                id : {
                    in: ids,
                }
            }
        }
    )
    revalidateTag(allUserRecordsTag, { expire: 0 });
    return Response.json({message:"User deleted successfully",deletedCount:response.count})
    
}

export async function PUT(request:NextRequest){
    const permission = await getPermission("update",request.headers)
    if (!permission.success){
        return Response.json(
          { error: "Really !You do not have permission to update user record.Fuck off from here" },
          { status: 403 },
        );
    }
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return Response.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }

    const fields = body as Record<string, unknown>;
    const ids = fields.ids;
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id): id is string => typeof id === "string")) {
        return Response.json({ error: "Provide a non-empty array of user IDs." }, { status: 400 });
    }

    const data: { name?: string; email?: string; phoneNumber?: string; role?: string } = {};
    for (const key of ["name", "email", "phoneNumber", "role"] as const) {
        const value = fields[key];
        if (value !== undefined) {
            if (typeof value !== "string") {
                return Response.json({ error: `${key} must be a string.` }, { status: 400 });
            }
            data[key] = value;
        }
    }

    if (Object.keys(data).length === 0) {
        return Response.json({ error: "Provide at least one field to update." }, { status: 400 });
    }

    const response = await prisma.user.updateMany({
        where : {
            id : { in: ids },
        },
        data,
    });
    revalidateTag(allUserRecordsTag, { expire: 0 });
    return Response.json({ message: "Users updated successfully", updatedCount: response.count });
}