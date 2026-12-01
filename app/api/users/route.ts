import prisma from "@/lib/prisma";
import { isPrivileged } from "@/utils/authentication";
import { NextRequest, NextResponse } from "next/server";

// retriew user details
//get user details
export async function GET(request : NextRequest){

        const havePrivilege = await isPrivileged(request, "users:read")

        if(!havePrivilege){
            return NextResponse.json(
                {
                    message : "You don't have the privilege to view users"
                },
                {
                    status : 403
                }
            )
        }

        // page numbers and sizees
        const pageNumberInString = request.nextUrl.searchParams.get("pageNumber")||"1"
        const pageSizeInString = request.nextUrl.searchParams.get("pageSize")||"10"
        const pageNumber = parseInt(pageNumberInString)
        const pageSize = parseInt(pageSizeInString)
        const userCount = await prisma.user.count()

        const totalPages = Math.ceil(userCount/pageSize)
        if(pageNumber > totalPages){
            return NextResponse.json(
                {
                    message : "Page number exceeds total pages",
                    totalPages : totalPages
                },
                {
                    status : 400
                }
            )
        }

        const users = await prisma.user.findMany({
            skip : (pageNumber - 1) * pageSize,
            take : pageSize,
            select : {
                id : true,
                email : true,
                phone : true,
                firstName : true,
                lastName : true,
                password : false,
                role : true,
                status : true,
                createdAt : true,
                lastLogin : true,
                privileges : true
            }
        })

        return NextResponse.json(
            {
                message: "Users fetched successfully",
                users: users,
                pagination : {
                    pageNumber : pageNumber,
                    pageSize : pageSize,
                    totalPages : totalPages,
                    totalCount : userCount
                }
            },
            {
                status: 200
            }
        );

}
