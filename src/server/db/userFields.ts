import { users } from "~/server/db/schema";

type UserColumns<Id, Username, FirstName, LastName, ImageUrl, DeletedAt> = {
  id: Id;
  username: Username;
  firstName: FirstName;
  lastName: LastName;
  imageUrl: ImageUrl;
  deletedAt: DeletedAt;
};

// Public profile columns only. Never add email here. Generic so aliased
// copies of the users table keep their own column types.
export const pickUserFields = <
  Id,
  Username,
  FirstName,
  LastName,
  ImageUrl,
  DeletedAt,
>(
  table: UserColumns<Id, Username, FirstName, LastName, ImageUrl, DeletedAt>,
) => ({
  id: table.id,
  username: table.username,
  firstName: table.firstName,
  lastName: table.lastName,
  imageUrl: table.imageUrl,
  deletedAt: table.deletedAt,
});

export const userFields = pickUserFields(users);
