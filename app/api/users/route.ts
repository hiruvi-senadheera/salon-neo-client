import prisma from "@/lib/prisma";
import { UserRegistrationRequestSchema } from "@/types/dto/userRegistrationRequest";
import { isPrivileged } from "@/utils/authentication";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import {z} from "zod"

// retriew user details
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


//Register user
export async function POST(request : NextRequest){

    //email, firstName, lastName, password, phone(optional)

    const body = await request.json()

    //validate the body using zod
    try{

        const parsedBody = UserRegistrationRequestSchema.parse(body)

        const existingUser = await prisma.user.findUnique(
            {
                where : {
                    email : parsedBody.email
                }
            }
        )

        if(existingUser != null){
            return NextResponse.json(
                {
                    message : "User with this email already exists"
                },
                {
                    status : 409
                }
            )
        }

        const passwordHash = await bcrypt.hash(body.password, 12)

        await prisma.user.create({
            data : {
                email : body.email,
                firstName : body.firstName,
                lastName : body.lastName,
                password : passwordHash,
                phone : body.phone
            }
        })
        return NextResponse.json(
            {
                message : "User created successfully"
            },
            {
                status : 201
            }
        )

    }catch(error){

        if(error instanceof z.ZodError){
            return NextResponse.json(
            {
                message : error.issues[0]?.message ?? "Invalid input",
            },
            {
                status : 400
            }
        )
        }
        
        return NextResponse.json(
            {
                message : "Invalid request body",
                error : error
            },
            {
                status : 400
            }
        )
    }
    
}
