"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getTiendaAccess } from "@/lib/auth/dal";
import { ok, fail, type ActionResult } from "@/lib/actions/types";
import {
  crearClienteSchema,
  type CrearClienteInput,
  actualizarClienteSchema,
  type ActualizarClienteInput,
} from "@/lib/validation/clientes";

export async function crearCliente(
  tiendaId: string,
  input: CrearClienteInput
): Promise<ActionResult<{ clienteId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const acceso = await getTiendaAccess(user.id, tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta tienda.");

  const parsed = crearClienteSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  try {
    const cliente = await prisma.cliente.create({
      data: {
        tiendaId,
        nombre: parsed.data.nombre,
        telefono: parsed.data.telefono ?? null,
        createdById: user.id,
      },
      select: { id: true },
    });

    revalidatePath(`/dashboard/t/${tiendaId}/clientes`);
    return ok({ clienteId: cliente.id });
  } catch (error) {
    console.error("crearCliente", error);
    return fail("No se pudo crear el cliente.");
  }
}

/** El tendero con acceso a la tienda del cliente puede editar sus datos. */
export async function actualizarCliente(
  clienteId: string,
  input: ActualizarClienteInput
): Promise<ActionResult<{ clienteId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const cliente = await prisma.cliente.findUnique({
    where: { id: clienteId },
    select: { id: true, tiendaId: true },
  });
  if (!cliente) return fail("El cliente no existe.");

  const acceso = await getTiendaAccess(user.id, cliente.tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a este cliente.");

  const parsed = actualizarClienteSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  try {
    await prisma.cliente.update({
      where: { id: clienteId },
      data: {
        nombre: parsed.data.nombre,
        telefono: parsed.data.telefono ?? null,
      },
    });

    revalidatePath(`/dashboard/t/${cliente.tiendaId}/clientes`);
    revalidatePath(`/dashboard/t/${cliente.tiendaId}/clientes/${clienteId}`);
    return ok({ clienteId });
  } catch (error) {
    console.error("actualizarCliente", error);
    return fail("No se pudo actualizar el cliente.");
  }
}

export async function listarClientes(tiendaId: string) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const acceso = await getTiendaAccess(user.id, tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a esta tienda.");

  try {
    const clientes = await prisma.cliente.findMany({
      where: { tiendaId },
      orderBy: { nombre: "asc" },
    });
    return ok(clientes);
  } catch (error) {
    console.error("listarClientes", error);
    return fail("No se pudieron cargar los clientes.");
  }
}

/** Cliente + su historial de cuentas de fiado (con items y pagos), para el detalle. */
export async function obtenerCliente(clienteId: string) {
  const user = await getCurrentUser();
  if (!user) return fail("No autenticado.");

  const cliente = await prisma.cliente.findUnique({
    where: { id: clienteId },
    include: {
      cuentasFiado: {
        orderBy: { createdAt: "desc" },
        include: { items: true, pagos: { orderBy: { fecha: "desc" } } },
      },
    },
  });
  if (!cliente) return fail("El cliente no existe.");

  const acceso = await getTiendaAccess(user.id, cliente.tiendaId);
  if (!acceso.allowed) return fail("No tienes acceso a este cliente.");

  return ok({
    ...cliente,
    cuentasFiado: cliente.cuentasFiado.map((cuenta) => ({
      ...cuenta,
      total: Number(cuenta.total),
      totalPagado: Number(cuenta.totalPagado),
      items: cuenta.items.map((item) => ({
        ...item,
        precio: Number(item.precio),
      })),
      pagos: cuenta.pagos.map((pago) => ({
        ...pago,
        monto: Number(pago.monto),
      })),
    })),
  });
}
