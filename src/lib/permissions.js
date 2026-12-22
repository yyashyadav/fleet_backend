import prisma from "@/lib/prisma";

export async function getAdminPermissions(adminId) {
    const adminRoles = await prisma.adminRole.findMany({
        where: {
            adminId,
        },
        include: {
            role: {
                include: {
                    permissions: {
                        include: {
                            permission: true,
                        },
                    },
                },
            },
        },
    });

    return adminRoles;
}

// export async function hasPermission(adminId, permissionKey) {
//     const adminRoles = await getAdminPermissions(adminId);

//     return adminRoles.some((adminRole) =>
//         adminRole.role.permissions.some(
//             (rolePermission) => rolePermission.permission.key === permissionKey
//         )
//     );
// }

export async function hasPermission(adminId, permissionKey) {
    const adminRole = await prisma.adminRole.findFirst({
        where: {
            adminId,
            role: {
                permissions: {
                    some: {
                        permission: {
                            key: permissionKey,
                        },
                    },
                },
            },
        },
        select: {
            adminId: true,
        },
    });

    return !!adminRole;
}

export async function getAdminPermissionKeys(adminId) {
    const adminRoles = await getAdminPermissions(adminId);

    const permissionKeys = adminRoles.flatMap((adminRole) =>
        adminRole.role.permissions.map(
            (rolePermission) => rolePermission.permission.key
        )
    );

    return [...new Set(permissionKeys)];
}